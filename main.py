from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import os, shutil

from pdf_reader import extract_text
from ai_engine import (
    generate_questions_from_document,
    generate_questions_from_topic,
    generate_mcqs_from_document,
    generate_mcqs_from_topic,
    evaluate_answer,
    get_hint
)

app = FastAPI(title="AI Viva Simulator")

app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])

app.mount("/static", StaticFiles(directory="static"), name="static")

# In-memory session state
GLOBAL_STATE = {"document_text": "", "current_topic": ""}


# --- Models ---
class TopicRequest(BaseModel):
    topic: str
    difficulty: Optional[str] = "medium"
    count: Optional[int] = 6
    question_type: Optional[str] = "written"  # "written" | "mcq"

class EvaluateRequest(BaseModel):
    question: str
    answer: str
    mode: str  # "document" | "topic"

class HintRequest(BaseModel):
    question: str
    mode: str  # "document" | "topic"


# --- Routes ---
@app.get("/")
async def serve_frontend():
    return FileResponse("static/index.html")

@app.get("/manifest.json")
async def serve_manifest():
    return FileResponse("static/manifest.json", media_type="application/manifest+json")

@app.get("/sw.js")
async def serve_sw():
    return FileResponse("static/sw.js", media_type="application/javascript")

@app.get("/favicon.ico")
async def serve_favicon():
    return FileResponse("static/favicon.png", media_type="image/png")


@app.post("/upload")
async def upload_pdf(
    file: UploadFile = File(...),
    difficulty: str = "medium",
    count: int = 6,
    question_type: str = "written"
):
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    temp_path = f"temp_{file.filename}"
    try:
        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        extracted_text = extract_text(temp_path)
        GLOBAL_STATE["document_text"] = extracted_text

        if question_type == "mcq":
            mcqs = await generate_mcqs_from_document(extracted_text, difficulty, count)
            return {"mode": "document", "question_type": "mcq", "mcqs": mcqs}
        else:
            questions = await generate_questions_from_document(extracted_text, difficulty, count)
            return {"mode": "document", "question_type": "written", "questions": questions}
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


@app.post("/generate-topic")
async def generate_topic(request: TopicRequest):
    if not request.topic or len(request.topic) < 3:
        raise HTTPException(status_code=400, detail="Topic must be at least 3 characters")

    GLOBAL_STATE["current_topic"] = request.topic
    count = max(3, min(request.count or 6, 15))  # clamp between 3 and 15

    if request.question_type == "mcq":
        mcqs = await generate_mcqs_from_topic(request.topic, request.difficulty or "medium", count)
        return {"mode": "topic", "question_type": "mcq", "mcqs": mcqs}
    else:
        questions = await generate_questions_from_topic(request.topic, request.difficulty or "medium", count)
        return {"mode": "topic", "question_type": "written", "questions": questions}


@app.post("/evaluate")
async def evaluate(request: EvaluateRequest):
    if request.mode not in ["document", "topic"]:
        raise HTTPException(status_code=400, detail="Invalid mode")

    if request.mode == "document":
        context = GLOBAL_STATE.get("document_text", "")
        if not context:
            raise HTTPException(status_code=400, detail="No document context. Upload a PDF first.")
    else:
        context = GLOBAL_STATE.get("current_topic", "")
        if not context:
            raise HTTPException(status_code=400, detail="No topic context. Generate topic first.")

    return await evaluate_answer(context, request.question, request.answer, request.mode)


@app.post("/hint")
async def hint_endpoint(request: HintRequest):
    if request.mode == "document":
        context = GLOBAL_STATE.get("document_text", "")
        if not context:
            raise HTTPException(status_code=400, detail="No document context.")
    else:
        context = GLOBAL_STATE.get("current_topic", "Unknown topic")

    hint = await get_hint(request.question, context, request.mode)
    return {"hint": hint}
