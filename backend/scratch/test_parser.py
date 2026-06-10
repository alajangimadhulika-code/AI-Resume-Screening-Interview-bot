import sys
import os
import google.generativeai as genai

# Try to load API key from environment variables or project settings
api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    try:
        # Add root to python path to import settings
        sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
        from backend.config import settings
        api_key = settings.GEMINI_API_KEY
    except ImportError:
        pass

if not api_key:
    raise ValueError("GEMINI_API_KEY environment variable not set. Please add it to your .env or export it.")

genai.configure(api_key=api_key)

test_resume = """
Johnathan Smith
johnathan.smith@outlook.com
+1-202-555-0143
Skills: Go, Kubernetes, Cloud Architecture, Python.
Experience:
Senior Infrastructure Engineer at CloudCorp (2021-Present)
Led transition of monolithic systems to Kubernetes, improving uptime to 99.99%.
"""

system_instruction = (
    "You are an expert resume parsing system. Parse the resume text and return a JSON structure containing: "
    "name (string), email (string), phone (string), skills (array of strings), "
    "education (array of objects: school, degree, field_of_study, year), "
    "certifications (array of strings), "
    "work_experience (array of objects: company, role, duration, description), "
    "projects (array of objects: name, description, technologies_used), "
    "achievements (array of strings)."
)
prompt = f"Extract all professional and educational fields from the following resume text:\n\n{test_resume}"

try:
    print("Initializing gemini-2.5-flash...")
    model = genai.GenerativeModel(
        model_name="models/gemini-2.5-flash",
        system_instruction=system_instruction
    )
    print("Calling generate_content in JSON mode...")
    response = model.generate_content(
        prompt,
        generation_config={"response_mime_type": "application/json"}
    )
    print("Response:")
    print(response.text)
except Exception as e:
    print(f"Failed: {e}")
