import os
import json
from google import genai
from google.genai import types
from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None

MAX_CONTENT_LENGTH = 3000
MODEL = "gemini-2.5-flash"

DIFFICULTY_INSTRUCTIONS = {
    "easy": "Focus on basic definitions, simple recall, and fundamental concepts. Keep questions simple and direct.",
    "medium": "Focus on conceptual understanding, mechanisms, and comparisons. Require explanation, not just recall.",
    "hard": "Focus on complex edge cases, design trade-offs, applied scenarios, and critical analysis."
}

def get_difficulty_instruction(difficulty: str) -> str:
    return DIFFICULTY_INSTRUCTIONS.get(difficulty.lower(), DIFFICULTY_INSTRUCTIONS["medium"])


async def generate_questions_from_document(content: str, difficulty: str = "medium", count: int = 6) -> list:
    if not client:
        return ["GEMINI_API_KEY not set in .env."]
    truncated = content[:MAX_CONTENT_LENGTH] if content else ""
    diff = get_difficulty_instruction(difficulty)
    prompt = f"""You are a university viva examiner.
Based ONLY on this text, generate exactly {count} concise viva questions (1-2 sentences each, no sub-parts).
Difficulty: {difficulty.upper()} — {diff}
Return JSON: {{"questions": ["q1", "q2", ...]}}

TEXT:
{truncated}"""
    try:
        r = await client.aio.models.generate_content(
            model=MODEL, contents=prompt,
            config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.4,
                system_instruction="You are a viva examiner. Return ONLY valid JSON.")
        )
        parsed = json.loads(r.text)
        return parsed.get("questions", parsed) if isinstance(parsed, dict) else parsed
    except Exception as e:
        print(f"Error generate_questions_from_document: {e}")
        return ["Error generating questions. Check API key."]


async def generate_questions_from_topic(topic: str, difficulty: str = "medium", count: int = 6) -> list:
    if not client:
        return ["GEMINI_API_KEY not set in .env."]
    diff = get_difficulty_instruction(difficulty)
    prompt = f"""You are a university viva examiner.
Generate exactly {count} concise viva questions (1-2 sentences each, no multi-part questions) on: "{topic}"
Difficulty: {difficulty.upper()} — {diff}
Questions should progress from basics to advanced.
Return JSON: {{"questions": ["q1", "q2", ...]}}"""
    try:
        r = await client.aio.models.generate_content(
            model=MODEL, contents=prompt,
            config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.5,
                system_instruction="You are a viva examiner. Return ONLY valid JSON.")
        )
        parsed = json.loads(r.text)
        return parsed.get("questions", parsed) if isinstance(parsed, dict) else parsed
    except Exception as e:
        print(f"Error generate_questions_from_topic: {e}")
        return ["Error generating topic questions. Check API key."]


async def generate_mcqs_from_topic(topic: str, difficulty: str = "medium", count: int = 6) -> list:
    """Returns list of {question, options: [A,B,C,D], correct: 'A'|'B'|'C'|'D', explanation}"""
    if not client:
        return []
    diff = get_difficulty_instruction(difficulty)
    prompt = f"""You are a university exam setter.
Generate exactly {count} multiple choice questions on: "{topic}"
Difficulty: {difficulty.upper()} — {diff}
Each question: 1 short sentence, 4 options (A,B,C,D), one correct answer.
Return JSON: {{"mcqs": [{{"question":"...", "options":{{"A":"...","B":"...","C":"...","D":"..."}},"correct":"A","explanation":"Short 1-sentence explanation"}}]}}"""
    try:
        r = await client.aio.models.generate_content(
            model=MODEL, contents=prompt,
            config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.4,
                system_instruction="You are an exam setter. Return ONLY valid JSON.")
        )
        parsed = json.loads(r.text)
        return parsed.get("mcqs", [])
    except Exception as e:
        print(f"Error generate_mcqs_from_topic: {e}")
        return []


async def generate_mcqs_from_document(content: str, difficulty: str = "medium", count: int = 6) -> list:
    if not client:
        return []
    truncated = content[:MAX_CONTENT_LENGTH] if content else ""
    diff = get_difficulty_instruction(difficulty)
    prompt = f"""You are a university exam setter.
Based ONLY on this text, generate exactly {count} multiple choice questions.
Difficulty: {difficulty.upper()} — {diff}
Each: 1 short sentence question, 4 options (A,B,C,D), one correct answer.
Return JSON: {{"mcqs": [{{"question":"...", "options":{{"A":"...","B":"...","C":"...","D":"..."}},"correct":"A","explanation":"Short 1-sentence explanation"}}]}}

TEXT:
{truncated}"""
    try:
        r = await client.aio.models.generate_content(
            model=MODEL, contents=prompt,
            config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.4,
                system_instruction="You are an exam setter. Return ONLY valid JSON.")
        )
        parsed = json.loads(r.text)
        return parsed.get("mcqs", [])
    except Exception as e:
        print(f"Error generate_mcqs_from_document: {e}")
        return []


async def get_hint(question: str, context: str, mode: str) -> str:
    if not client:
        return "Hint unavailable — check API key."
    ctx = f"Document context: {context[:500]}" if mode == "document" else f"Topic: {context}"
    prompt = f"""{ctx}
Question: "{question}"
Give a single short hint (1 sentence) that guides thinking without revealing the answer."""
    try:
        r = await client.aio.models.generate_content(
            model=MODEL, contents=prompt,
            config=types.GenerateContentConfig(temperature=0.3,
                system_instruction="You are a helpful tutor giving subtle hints.")
        )
        return r.text.strip()
    except Exception as e:
        print(f"Error get_hint: {e}")
        return "Hint unavailable at this time."


async def evaluate_answer(context: str, question: str, answer: str, mode: str) -> dict:
    if not client:
        return {"score": 0, "feedback": "GEMINI_API_KEY not set.", "weak_area": "System Error", "improvement_tip": "Add API key."}
    ctx = f"Document excerpt:\n{context[:MAX_CONTENT_LENGTH]}" if mode == "document" else f"Topic: '{context}'"
    prompt = f"""You are a strict university viva examiner.
{ctx}
QUESTION: "{question}"
STUDENT ANSWER: "{answer}"
Evaluate concisely. Return JSON:
{{"score":<0-10>,"feedback":"<2-3 sentences max>","weak_area":"<3 words max or None>","improvement_tip":"<1 sentence>"}}"""
    try:
        r = await client.aio.models.generate_content(
            model=MODEL, contents=prompt,
            config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.2,
                system_instruction="You are a viva examiner. Return ONLY valid JSON.")
        )
        return json.loads(r.text)
    except Exception as e:
        print(f"Error evaluate_answer: {e}")
        return {"score": 0, "feedback": "Evaluation error.", "weak_area": "System Error", "improvement_tip": "Try again."}
