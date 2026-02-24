# 🎓 AI Viva Simulator (Dual Mode)

A complete local AI Viva Simulator that allows students to practice viva either by uploading study material (PDF) or by specifying a specific topic.

## Features

- **Mode 1 — Upload Study Material (PDF Mode)**: Upload a PDF document, and the AI will act as an examiner, generating viva questions strictly based on the provided material.
- **Mode 2 — Topic-Based Practice (No PDF Needed)**: Type any academic topic, and the AI will generate structured viva questions ranging from basic to applied concepts.
- **Real-Time Evaluation**: Answer questions interactively, and receive an instant score (out of 10), feedback on correctness, identification of weak concepts, and revision tips.
- **Modern Academic UI**: A clean, animated, dark-themed tabbed interface built with TailwindCSS and vanilla JS.

## Tech Stack

- **Backend**: Python 3.10+, FastAPI, PyMuPDF (fitz), Gemini API
- **Frontend**: HTML5, Vanilla JavaScript, TailwindCSS (CDN)
- **Data Storage**: In-memory (No database needed for execution)

## Setup Instructions

### 1. Prerequisites

Ensure you have Python 3.10+ installed on your local machine.

### 2. Installation

1. Clone or download this project directory.
2. Navigate to the project folder:
    ```bash
    cd ai-viva
    ```
3. (Recommended) Create a virtual environment:
    ```bash
    python -m venv venv
    source venv/bin/activate  # On Windows use `venv\Scripts\activate`
    ```
4. Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```

### 3. API Key Setup

1. Create a `.env` file in the root directory:
    ```bash
    touch .env
    ```
2. Add your Gemini API Key to the `.env` file:
    ```
    GEMINI_API_KEY=your_actual_api_key_here
    ```
    Alternative you can set it directly in your environment before running.

### 4. Running the Application

Start the FastAPI local development server with live reload:

```bash
uvicorn main:app --reload
```

### 5. Access the Simulator

Open your web browser and go to:
**http://localhost:8000**

## How to Try It Out

### PDF Mode

1. Click the "Upload PDF" tab.
2. Drag and drop any academic or lecture notes PDF (e.g., Computer Networks, OS).
3. Click "Generate Questions" and answer the generated questions.

### Topic Mode

1. Click the "Practice by Topic" tab.
2. Enter a topic such as:
    - `Computer Networks - TCP/IP`
    - `DBMS Normalization`
    - `Operating Systems - Deadlocks`
3. Click "Generate Questions" and try answering them.

## Screenshots

_Placeholder for simulator screenshots showing the futuristic evaluation cards and document parsing._
