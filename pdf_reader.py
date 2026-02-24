import fitz  # PyMuPDF
import re

def extract_text(path: str) -> str:
    """
    Reads all pages of a PDF from the given file path, extracts the text,
    removes extra whitespace, and returns the cleaned text.
    """
    text_content = []

    try:
        # Open the PDF using PyMuPDF
        with fitz.open(path) as doc:
            for page in doc:
                text_content.append(page.get_text())

        # Join all extracted text
        full_text = "\n".join(text_content)

        # Clean up whitespace: replace multiple spaces/newlines with a single space or newlines
        clean_text = re.sub(r'\s+', ' ', full_text).strip()

        return clean_text
    except Exception as e:
        print(f"Error reading PDF: {e}")
        return ""
