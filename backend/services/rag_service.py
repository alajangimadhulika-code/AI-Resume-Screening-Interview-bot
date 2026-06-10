import os
import logging
from typing import List, Dict, Any, Optional
from backend.config import settings
from backend.services.gemini_service import api_key_configured
import google.generativeai as genai

logger = logging.getLogger(__name__)

# Standard interview question bank
SEED_QUESTIONS = [
    # Technical - Python & FastAPI
    {"text": "Explain the difference between sync and async handlers in FastAPI, and when you should use each.", "type": "Technical", "difficulty": "Intermediate", "citation": "FastAPI Docs: Concurrency and async / await"},
    {"text": "How does FastAPI leverage Pydantic for request validation, serialization, and auto-generated OpenAPI documentation?", "type": "Technical", "difficulty": "Intermediate", "citation": "FastAPI Docs: Tutorial - Path Parameters"},
    {"text": "Explain the Python Global Interpreter Lock (GIL) and how it affects multi-threaded execution.", "type": "Technical", "difficulty": "Advanced", "citation": "Python Wiki: Global Interpreter Lock"},
    {"text": "What are Python decorators, and how would you implement a custom decorator to log API request latency?", "type": "Technical", "difficulty": "Intermediate", "citation": "Real Python: Primer on Python Decorators"},
    {"text": "Explain SQLAlchemy session management. What is the difference between commit(), flush(), and rollback()?", "type": "Technical", "difficulty": "Intermediate", "citation": "SQLAlchemy Docs: Session Basics"},
    {"text": "How do you optimize slow database queries in SQLAlchemy? Discuss indexes, lazy vs eager loading, and execution plans.", "type": "Technical", "difficulty": "Advanced", "citation": "SQLAlchemy Docs: Performance Tuning"},
    
    # Technical - Frontend React & CSS
    {"text": "What is the Virtual DOM, and how does React's reconciliation algorithm optimize page re-renders?", "type": "Technical", "difficulty": "Intermediate", "citation": "React Docs: Reconciliation"},
    {"text": "Explain the difference between useEffect, useMemo, and useCallback hooks, and describe the performance problems they prevent.", "type": "Technical", "difficulty": "Intermediate", "citation": "React Docs: Hooks API Reference"},
    {"text": "How does CSS Flexbox differ from CSS Grid, and what are their respective sweet spots in modern responsive design?", "type": "Technical", "difficulty": "Beginner", "citation": "W3Schools: CSS Flexbox vs Grid"},
    {"text": "What is state-lifting in React? When should you transition state from local component state to context or redux?", "type": "Technical", "difficulty": "Beginner", "citation": "React Docs: Lifting State Up"},
    
    # Technical - DevOps & Architecture
    {"text": "Explain how Docker containers isolate environments, and how you would build a multi-stage Dockerfile for a React app.", "type": "Technical", "difficulty": "Intermediate", "citation": "Docker Docs: Multi-stage builds"},
    {"text": "What is horizontal scaling vs vertical scaling? How do load balancers distribute traffic in high-traffic deployments?", "type": "Technical", "difficulty": "Intermediate", "citation": "AWS Whitepaper: Scaling Architectures"},
    {"text": "Explain the concept of JWT (JSON Web Tokens). What are the security risks associated with storing JWTs in localStorage vs httpOnly cookies?", "type": "Technical", "difficulty": "Advanced", "citation": "OWASP: Session Management Cheat Sheet"},
    
    # HR & Behavioral
    {"text": "Tell me about yourself, your career path, and why you are interested in this position.", "type": "HR", "difficulty": "Beginner", "citation": "HR Best Practices"},
    {"text": "Why should we hire you? What unique skills and experience will you bring to our team?", "type": "HR", "difficulty": "Beginner", "citation": "HR Best Practices"},
    {"text": "Where do you see yourself in five years? How does this role align with your long-term career goals?", "type": "HR", "difficulty": "Beginner", "citation": "HR Best Practices"},
    {"text": "Describe a major technical challenge you faced in a past project. How did you diagnose, troubleshoot, and solve it?", "type": "Behavioral", "difficulty": "Intermediate", "citation": "STAR Interview Method"},
    {"text": "Explain a situation where you had a conflict with a colleague or manager. How did you address the conflict and what was the outcome?", "type": "Behavioral", "difficulty": "Intermediate", "citation": "STAR Interview Method"},
    {"text": "Describe a project that failed or missed its deadline. What went wrong, what did you learn, and what would you do differently?", "type": "Behavioral", "difficulty": "Intermediate", "citation": "STAR Interview Method"}
]

class QuestionRAGService:
    def __init__(self):
        self.pc = None
        self.index = None
        self.fallback_db = SEED_QUESTIONS
        self.use_fallback = False
        
        try:
            # Check if Pinecone API Key is configured and not placeholder
            if not settings.PINECONE_API_KEY or settings.PINECONE_API_KEY.startswith("your_"):
                raise ValueError("Pinecone API Key is not configured.")
                
            from pinecone import Pinecone, ServerlessSpec
            
            # Initialize Pinecone
            self.pc = Pinecone(api_key=settings.PINECONE_API_KEY)
            
            # Create index if it does not exist
            existing_indexes = [idx.name for idx in self.pc.list_indexes()]
            if settings.PINECONE_INDEX_NAME not in existing_indexes:
                logger.info(f"Creating Pinecone index '{settings.PINECONE_INDEX_NAME}'...")
                self.pc.create_index(
                    name=settings.PINECONE_INDEX_NAME,
                    dimension=1024,  # gemini-embedding-001 vector dimension requested
                    metric="cosine",
                    spec=ServerlessSpec(
                        cloud="aws",
                        region="us-east-1"
                    )
                )
                
            self.index = self.pc.Index(settings.PINECONE_INDEX_NAME)
            
            # Check if index has vectors by running a stats check
            stats = self.index.describe_index_stats()
            if stats.total_vector_count == 0:
                self._seed_pinecone()
            logger.info("Pinecone RAG Service initialized successfully.")
        except Exception as e:
            logger.warning(f"Failed to initialize Pinecone: {e}. Switching to Python keyword search RAG.")
            self.use_fallback = True
 
    def _seed_pinecone(self):
        """
        Seed Pinecone with standard interview questions.
        """
        documents = []
        metadatas = []
        ids = []
        
        for index, q in enumerate(SEED_QUESTIONS):
            documents.append(q["text"])
            metadatas.append({
                "text": q["text"],
                "type": q["type"],
                "difficulty": q["difficulty"],
                "citation": q["citation"]
            })
            ids.append(f"q_{index}")
            
        embeddings = None
        if api_key_configured:
            try:
                embed_res = genai.embed_content(
                    model="models/gemini-embedding-001",
                    content=documents,
                    output_dimensionality=1024
                )
                embeddings = embed_res["embedding"]
            except Exception as e:
                logger.warning(f"Could not generate Gemini embeddings for seed: {e}. Falling back to default list.")
        
        if embeddings:
            try:
                vectors = []
                for i in range(len(ids)):
                    vectors.append((ids[i], embeddings[i], metadatas[i]))
                
                # Upsert vectors
                self.index.upsert(vectors=vectors)
                logger.info(f"Seeded {len(SEED_QUESTIONS)} questions into Pinecone.")
            except Exception as e:
                logger.error(f"Error seeding Pinecone: {e}")
                self.use_fallback = True
        else:
            logger.warning("No embeddings generated for seeding Pinecone. Using fallback mode.")
            self.use_fallback = True
 
    def search_questions(self, query: str, count: int = 5, category: Optional[str] = None, difficulty: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Query Pinecone vector database or fallback index for matching questions.
        """
        if self.use_fallback:
            return self._search_fallback(query, count, category, difficulty)
            
        try:
            embeddings = None
            if api_key_configured:
                try:
                    embed_res = genai.embed_content(
                        model="models/gemini-embedding-001",
                        content=query,
                        output_dimensionality=1024
                    )
                    embeddings = embed_res["embedding"]
                except Exception as e:
                    logger.warning(f"Could not generate Gemini embeddings for query: {e}. Running fallback.")
            
            if not embeddings:
                return self._search_fallback(query, count, category, difficulty)
 
            # Construct filter dictionary for Pinecone
            filter_dict = {}
            if category:
                filter_dict["type"] = category
            if difficulty:
                filter_dict["difficulty"] = difficulty
                
            query_res = self.index.query(
                vector=embeddings,
                top_k=count,
                include_metadata=True,
                filter=filter_dict if filter_dict else None
            )
            
            output = []
            if query_res and "matches" in query_res:
                for match in query_res["matches"]:
                    meta = match.get("metadata", {})
                    output.append({
                        "text": meta.get("text", ""),
                        "type": meta.get("type", ""),
                        "difficulty": meta.get("difficulty", ""),
                        "citation": meta.get("citation", "")
                    })
            
            # If we didn't find enough, pad with fallback
            if len(output) < count:
                padding = self._search_fallback(query, count - len(output), category, difficulty)
                for item in padding:
                    if item["text"] not in [o["text"] for o in output]:
                        output.append(item)
            return output[:count]
            
        except Exception as e:
            logger.error(f"Error querying Pinecone: {e}. Running fallback.")
            return self._search_fallback(query, count, category, difficulty)
 
    def _search_fallback(self, query: str, count: int = 5, category: Optional[str] = None, difficulty: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Simple, robust keyword/filtering fallback search.
        """
        tokens = set(query.lower().split())
        matched_scores = []
        
        for q in self.fallback_db:
            if category and q["type"] != category:
                continue
            if difficulty and q["difficulty"].lower() != difficulty.lower():
                continue
                
            # Score based on keyword overlaps
            text_lower = q["text"].lower()
            score = sum(1 for token in tokens if token in text_lower)
            matched_scores.append((score, q))
            
        # Sort by score descending
        matched_scores.sort(key=lambda x: x[0], reverse=True)
        return [item[1] for item in matched_scores[:count]]
 
# Singleton instance
rag_service = QuestionRAGService()
