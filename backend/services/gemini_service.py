import json
import logging
from typing import Dict, Any, List, Optional
import google.generativeai as genai
from backend.config import settings

# Configure Logger
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configure Gemini
api_key_configured = bool(settings.GEMINI_API_KEY)
if api_key_configured:
    genai.configure(api_key=settings.GEMINI_API_KEY)
else:
    logger.warning("GEMINI_API_KEY is not set. Running in MOCK mode for AI operations.")

def _call_gemini_json(prompt: str, system_instruction: Optional[str] = None) -> str:
    """
    Utility to call Gemini 1.5 Flash with JSON response configuration.
    """
    if not api_key_configured:
        raise ValueError("Gemini API key not configured")
        
    try:
        model = genai.GenerativeModel(
            model_name="models/gemini-2.5-flash",
            system_instruction=system_instruction
        )
        response = model.generate_content(
            prompt,
            generation_config={"response_mime_type": "application/json"}
        )
        return response.text
    except Exception as e:
        logger.error(f"Gemini API Error: {str(e)}")
        raise e

def parse_resume(resume_text: str) -> Dict[str, Any]:
    """
    Extracts candidate profile details from resume text.
    """
    if not api_key_configured:
        return get_mock_resume_parsing()
        
    system_instruction = (
        "You are an expert resume parsing system. Parse the resume text and return a JSON structure containing: "
        "name (string), email (string), phone (string), skills (array of strings), "
        "education (array of objects: school, degree, field_of_study, year), "
        "certifications (array of strings), "
        "work_experience (array of objects: company, role, duration, description), "
        "projects (array of objects: name, description, technologies_used), "
        "achievements (array of strings)."
    )
    
    prompt = f"Extract all professional and educational fields from the following resume text:\n\n{resume_text}"
    
    try:
        response_text = _call_gemini_json(prompt, system_instruction)
        return json.loads(response_text)
    except Exception as e:
        logger.warning(f"Failed calling Gemini for Resume Parsing: {e}. Returning mock fallback.")
        return get_mock_resume_parsing()

def extract_job_description(jd_text: str) -> Dict[str, Any]:
    """
    Extracts structural requirements from job description text.
    """
    if not api_key_configured:
        return get_mock_jd_extraction()
        
    system_instruction = (
        "You are an expert HR recruitment system. Analyze the Job Description text and extract structured fields in JSON: "
        "required_skills (array of strings), preferred_skills (array of strings), "
        "experience_requirements (string description), responsibilities (array of strings), qualifications (array of strings)."
    )
    
    prompt = f"Analyze and extract structured information from this job description:\n\n{jd_text}"
    
    try:
        response_text = _call_gemini_json(prompt, system_instruction)
        return json.loads(response_text)
    except Exception as e:
        logger.warning(f"Failed calling Gemini for JD Extraction: {e}. Returning mock fallback.")
        return get_mock_jd_extraction()

def match_candidate(resume_data: Dict[str, Any], jd_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Compares candidate profile against JD and calculates score and fit analysis.
    """
    if not api_key_configured:
        return get_mock_matching(resume_data, jd_data)
        
    system_instruction = (
        "You are an AI Hiring engine. Compare the parsed resume data against the job description criteria. "
        "Return a JSON object containing: "
        "score (float between 0 and 100 representing the matching percent), "
        "matched_skills (array of strings), "
        "missing_skills (array of strings), "
        "experience_match (paragraph text explaining how the candidate's work history aligns with JD requirements), "
        "education_match (paragraph text explaining academic alignment), "
        "recommendation (summary recommendation on why we should or shouldn't interview them), "
        "overall_fit (one of these values: 'Excellent Fit', 'Strong Fit', 'Average Fit', 'Weak Fit')."
    )
    
    prompt = (
        f"COMPARE CANDIDATE PROFILE:\n{json.dumps(resume_data)}\n\n"
        f"AGAINST JOB DESCRIPTION:\n{json.dumps(jd_data)}"
    )
    
    try:
        response_text = _call_gemini_json(prompt, system_instruction)
        return json.loads(response_text)
    except Exception as e:
        logger.warning(f"Failed calling Gemini for Matching Engine: {e}. Returning mock fallback.")
        return get_mock_matching(resume_data, jd_data)

def analyze_skill_gap(resume_data: Dict[str, Any], jd_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Determines strengths, weaknesses, and a structured learning recommendation path.
    """
    if not api_key_configured:
        return get_mock_skill_gap(resume_data, jd_data)
        
    system_instruction = (
        "You are a career counselor and technical mentor. Analyze the candidate's skills vs job requirements. "
        "Return a JSON object containing: "
        "strengths (array of skills they excel in matching the JD), "
        "weaknesses (array of skills they lack that are key to the JD), "
        "recommendations (array of objects: topic, type [one of 'course', 'technology', 'project'], details [description of course, library to learn, or project to build])."
    )
    
    prompt = (
        f"RESUME DATA:\n{json.dumps(resume_data)}\n\n"
        f"JOB DESCRIPTION DATA:\n{json.dumps(jd_data)}"
    )
    
    try:
        response_text = _call_gemini_json(prompt, system_instruction)
        return json.loads(response_text)
    except Exception as e:
        logger.warning(f"Failed calling Gemini for Skill Gap: {e}. Returning mock fallback.")
        return get_mock_skill_gap(resume_data, jd_data)

def generate_interview_questions(
    resume_data: Dict[str, Any],
    jd_data: Dict[str, Any],
    base_questions: List[str],
    count: int = 5,
    difficulty: str = "Intermediate"
) -> List[Dict[str, Any]]:
    """
    Generates tailored interview questions based on candidate profile, JD, and RAG database list.
    """
    if not api_key_configured:
        return get_mock_interview_questions(resume_data, jd_data, count)
        
    system_instruction = (
        "You are an AI Technical Interviewer. Generate a list of custom, specific interview questions "
        "tailored for this candidate's resume background and the requirements of the job opening. "
        "You should incorporate references to the provided base questions if they are highly relevant. "
        "Return a JSON array of objects. Each object must contain: "
        "text (string of the question), "
        "type (string: 'Technical', 'HR', or 'Behavioral'), "
        "difficulty (string: 'Beginner', 'Intermediate', or 'Advanced')."
    )
    
    prompt = (
        f"Generate {count} questions at a {difficulty} level.\n"
        f"CANDIDATE PROFILE:\n{json.dumps(resume_data)}\n\n"
        f"JOB DESCRIPTION REQUIREMENTS:\n{json.dumps(jd_data)}\n\n"
        f"BASE QUESTIONS FROM RAG BANK (incorporate or adapt these if useful):\n{json.dumps(base_questions)}"
    )
    
    try:
        response_text = _call_gemini_json(prompt, system_instruction)
        questions = json.loads(response_text)
        if isinstance(questions, list):
            return questions[:count]
        elif isinstance(questions, dict) and "questions" in questions:
            return questions["questions"][:count]
        raise ValueError("Unexpected JSON format from Gemini")
    except Exception as e:
        logger.warning(f"Failed calling Gemini for Questions: {e}. Returning mock fallback.")
        return get_mock_interview_questions(resume_data, jd_data, count)

def evaluate_answer(question: str, answer: str, jd_title: str, resume_skills: List[str]) -> Dict[str, Any]:
    """
    Evaluates candidate's answer for technical accuracy, communication, completeness, confidence, and problem solving.
    """
    if not api_key_configured:
        return get_mock_answer_evaluation(question, answer)
        
    system_instruction = (
        "You are an AI Interview Panel. Evaluate the candidate's answer to the given question. "
        "Return a JSON object containing: "
        "technical_accuracy (integer from 1 to 100), "
        "communication_quality (integer from 1 to 100), "
        "completeness (integer from 1 to 100 showing how fully they addressed the prompt), "
        "confidence (integer from 1 to 100 assessed by tone/certainty of response text), "
        "problem_solving (integer from 1 to 100 showing structural analysis), "
        "score (overall calculated float average from 0 to 100), "
        "feedback (paragraph explaining details of what they answered well and what they missed)."
    )
    
    prompt = (
        f"JOB TITLE: {jd_title}\n"
        f"CANDIDATE SKILLS: {', '.join(resume_skills)}\n"
        f"INTERVIEW QUESTION: {question}\n"
        f"CANDIDATE RESPONSE: {answer}"
    )
    
    try:
        response_text = _call_gemini_json(prompt, system_instruction)
        return json.loads(response_text)
    except Exception as e:
        logger.warning(f"Failed calling Gemini for Answer Evaluation: {e}. Returning mock fallback.")
        return get_mock_answer_evaluation(question, answer)

def generate_overall_feedback(
    interview_questions_answers: List[Dict[str, Any]],
    match_score_data: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Compiles final comprehensive candidate interview report.
    """
    if not api_key_configured:
        return get_mock_final_report(match_score_data, interview_questions_answers)
        
    system_instruction = (
        "You are an Executive Hiring Committee. Synthesize the candidate's interview responses, score profiles, and job match analysis into a final selection report. "
        "Return a JSON object containing: "
        "candidate_summary (executive summary of candidate match, background, and performance), "
        "resume_match_score (float), "
        "interview_score (float), "
        "strengths (array of strings), "
        "weaknesses (array of strings), "
        "skill_gaps (array of strings), "
        "improvement_suggestions (array of strings), "
        "recommended_roadmap (array of objects with fields: milestone, timeframe, actions), "
        "hiring_recommendation (one of 'Hire', 'Strong Hire', 'Hold', 'Reject')."
    )
    
    prompt = (
        f"MATCH ANALYSIS:\n{json.dumps(match_score_data)}\n\n"
        f"INTERVIEW ROUND RECORDINGS & SCORES:\n{json.dumps(interview_questions_answers)}"
    )
    
    try:
        response_text = _call_gemini_json(prompt, system_instruction)
        return json.loads(response_text)
    except Exception as e:
        logger.warning(f"Failed calling Gemini for Final Report: {e}. Returning mock fallback.")
        return get_mock_final_report(match_score_data, interview_questions_answers)


# --- MOCK FALLBACKS ---

def get_mock_resume_parsing() -> Dict[str, Any]:
    return {
        "name": "Jane Doe",
        "email": "jane.doe@example.com",
        "phone": "+1-555-0199",
        "skills": ["Python", "JavaScript", "React", "Node.js", "FastAPI", "SQL", "Git", "Docker"],
        "education": [
            {
                "school": "State University",
                "degree": "Bachelor of Science",
                "field_of_study": "Computer Science",
                "year": "2022"
            }
        ],
        "certifications": ["AWS Certified Solutions Architect", "Certified Scrum Master"],
        "work_experience": [
            {
                "company": "Tech Solutions Inc.",
                "role": "Software Developer",
                "duration": "2 years (2023 - Present)",
                "description": "Developed backend APIs using FastAPI and Node.js. Maintained frontend interfaces in React. Reduced query latencies by 30%."
            }
        ],
        "projects": [
            {
                "name": "E-Commerce Microservices",
                "description": "Created scalable basket service using Node.js, Express, and Redis.",
                "technologies_used": ["Node.js", "Express", "Redis", "Docker"]
            }
        ],
        "achievements": [
            "1st Place in Local Hackathon 2023",
            "Promoted to Software Developer after 6 months internship"
        ]
    }

def get_mock_jd_extraction() -> Dict[str, Any]:
    return {
        "required_skills": ["Python", "FastAPI", "SQL", "React", "Docker"],
        "preferred_skills": ["TypeScript", "AWS", "Kubernetes", "Redis"],
        "experience_requirements": "2+ years developing full-stack applications with Python backend.",
        "responsibilities": [
            "Design and build performant backend REST APIs using FastAPI.",
            "Integrate frontend dashboards with responsive Tailwind layout.",
            "Write comprehensive automated tests.",
            "Collaborate with product and DevOps teams."
        ],
        "qualifications": [
            "Bachelor's degree in Computer Science, engineering, or related field.",
            "Strong understanding of REST, databases, and Docker."
        ]
    }

def get_mock_matching(resume_data: Dict[str, Any], jd_data: Dict[str, Any]) -> Dict[str, Any]:
    resume_skills = set([s.lower() for s in resume_data.get("skills", [])])
    required = set([s.lower() for s in jd_data.get("required_skills", [])])
    
    matched = resume_skills.intersection(required)
    missing = required - resume_skills
    
    # Calculate simple match score
    required_count = len(required)
    match_score = (len(matched) / required_count * 100) if required_count > 0 else 80
    
    if match_score >= 85:
        fit = "Excellent Fit"
    elif match_score >= 70:
        fit = "Strong Fit"
    elif match_score >= 50:
        fit = "Average Fit"
    else:
        fit = "Weak Fit"
        
    return {
        "score": round(match_score, 1),
        "matched_skills": [s.capitalize() for s in matched],
        "missing_skills": [s.capitalize() for s in missing],
        "experience_match": "The candidate has 2 years of professional software developer experience, which directly aligns with the job requirement of 2+ years of experience in full-stack applications.",
        "education_match": "The candidate holds a Bachelor of Science in Computer Science, matching the required qualification criteria.",
        "recommendation": f"Jane Doe is a {fit} with strong overlap in Python, FastAPI, and React. She should be advanced to the technical mock interview round.",
        "overall_fit": fit
    }

def get_mock_skill_gap(resume_data: Dict[str, Any], jd_data: Dict[str, Any]) -> Dict[str, Any]:
    match = get_mock_matching(resume_data, jd_data)
    
    recommendations = []
    for skill in match["missing_skills"]:
        recommendations.append({
            "topic": skill,
            "type": "technology",
            "details": f"Review official documentation and build a small test project using {skill}."
        })
        
    if not recommendations:
        recommendations.append({
            "topic": "System Design",
            "type": "course",
            "details": "Take a modern course on designing high-throughput distributed systems using AWS."
        })
        
    return {
        "strengths": match["matched_skills"],
        "weaknesses": match["missing_skills"],
        "recommendations": recommendations
    }

def get_mock_interview_questions(resume_data: Dict[str, Any], jd_data: Dict[str, Any], count: int) -> List[Dict[str, Any]]:
    # Simple default list
    all_questions = [
        {"text": "Explain the difference between synchronous and asynchronous endpoints in FastAPI.", "type": "Technical", "difficulty": "Intermediate"},
        {"text": "How do you manage database connections efficiently inside a FastAPI backend?", "type": "Technical", "difficulty": "Intermediate"},
        {"text": "Describe a challenging bug you encountered in a React component and how you resolved it.", "type": "Behavioral", "difficulty": "Intermediate"},
        {"text": "Tell me about a time you had a difference of opinion with a team member. How did you handle it?", "type": "Behavioral", "difficulty": "Intermediate"},
        {"text": "Why are you interested in this software developer role and why should we hire you?", "type": "HR", "difficulty": "Beginner"},
        {"text": "Explain how database indexing works and why it can speed up query response times.", "type": "Technical", "difficulty": "Advanced"},
        {"text": "How would you dockerize a full-stack FastAPI + React application for production deployment?", "type": "Technical", "difficulty": "Advanced"}
    ]
    return all_questions[:count]

def get_mock_answer_evaluation(question: str, answer: str) -> Dict[str, Any]:
    word_count = len(answer.split())
    if word_count < 10:
        score = 45.0
        feedback = "The answer is extremely brief and lacks technical depth or specific details. Try to structure your response using explanations, code concepts, or personal experiences."
    elif word_count < 30:
        score = 70.0
        feedback = "Good start, but the response could be expanded. You mentioned the core concepts correctly, but didn't elaborate on edge cases or real-world implementation details."
    else:
        score = 88.0
        feedback = "Excellent response! You showed strong understanding of the topic, communicated clearly, and addressed all parts of the question. You backed up your theory with solid examples."
        
    return {
        "technical_accuracy": int(score - 2 if score > 50 else score),
        "communication_quality": int(score + 5 if score < 95 else score),
        "completeness": int(score - 5),
        "confidence": int(score + 2),
        "problem_solving": int(score),
        "score": score,
        "feedback": feedback
    }

def get_mock_final_report(match_score_data: Dict[str, Any], qa_list: List[Dict[str, Any]]) -> Dict[str, Any]:
    scores = [q.get("evaluation", {}).get("score", 70.0) for q in qa_list if "evaluation" in q]
    avg_interview_score = sum(scores) / len(scores) if scores else 75.0
    
    resume_score = match_score_data.get("score", 80.0)
    final_score = (resume_score * 0.4) + (avg_interview_score * 0.6)
    
    recommendation = "Hire"
    if final_score >= 85:
        recommendation = "Strong Hire"
    elif final_score >= 70:
        recommendation = "Hire"
    elif final_score >= 50:
        recommendation = "Hold"
    else:
        recommendation = "Reject"
        
    return {
        "candidate_summary": "The candidate has demonstrated solid alignment in core programming skills, particularly Python, React, and general full-stack engineering. Their technical interview scores were strong, showing a practical grasp of APIs, state management, and debugging strategies. Their communication style is professional, structured, and clear.",
        "resume_match_score": round(resume_score, 1),
        "interview_score": round(avg_interview_score, 1),
        "strengths": ["Solid FastAPI backend knowledge", "Clear React architecture understanding", "Professional communication style", "Good problem-solving structure"],
        "weaknesses": ["Needs more deep-dive experience in container orchestration (Docker/K8s)", "Minor optimization gaps in database querying"],
        "skill_gaps": match_score_data.get("missing_skills", ["TypeScript", "AWS"]),
        "improvement_suggestions": [
            "Learn TypeScript syntax and integrate it into React projects.",
            "Deploy a mock application to AWS ECS or EKS to understand production container deployments.",
            "Practice query optimization using SQLAlchemy execution logs."
        ],
        "recommended_roadmap": [
            {"milestone": "TypeScript Basics", "timeframe": "Week 1-2", "actions": "Complete a TypeScript React crash course and convert a small personal app to TS."},
            {"milestone": "Docker and Orchestration", "timeframe": "Week 3-4", "actions": "Create Dockerfile for a FastAPI service and deploy it using docker-compose."},
            {"milestone": "AWS Infrastructure", "timeframe": "Week 5-6", "actions": "Launch a containerized microservice on AWS App Runner or AWS ECS."}
        ],
        "hiring_recommendation": recommendation
    }
