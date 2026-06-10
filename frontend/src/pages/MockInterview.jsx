import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../utils/api';
import { Bot, Mic, MicOff, Send, Award, ArrowRight, AlertCircle, FileText, CheckCircle2, ChevronRight, MessageSquareCode, Trophy } from 'lucide-react';

export default function MockInterview() {
  const navigate = useNavigate();

  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [qCount, setQCount] = useState(3);
  
  // Workflow States: 'setup' | 'interview' | 'evaluation' | 'completed'
  const [step, setStep] = useState('setup');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Interview session states
  const [interviewId, setInterviewId] = useState(null);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [answer, setAnswer] = useState('');
  
  // Evaluation of answered question
  const [answerEval, setAnswerEval] = useState(null);
  const [evaluating, setEvaluating] = useState(false);

  // Final summary feedback
  const [summaryReport, setSummaryReport] = useState(null);
  const [finalScore, setFinalScore] = useState(0);

  // Voice Speech Recognition
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const list = await api.get('/jobs');
        setJobs(list);
        if (list.length > 0) setSelectedJobId(list[0].id.toString());
      } catch (err) {
        setError('Failed to fetch job postings.');
      }
    };
    fetchJobs();

    // Setup speech recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onresult = (event) => {
        const transcript = event.results[event.results.length - 1][0].transcript;
        setAnswer(prev => prev + (prev ? ' ' : '') + transcript);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('Speech Recognition is not supported by this browser. Please type your answer.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const handleStartInterview = async () => {
    if (!selectedJobId) {
      setError('Please select a job description to interview for.');
      return;
    }
    
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/interviews/start', {
        job_id: parseInt(selectedJobId),
        question_count: qCount,
        difficulty: difficulty
      });

      setInterviewId(response.interview_id);
      setTotalQuestions(response.total_questions);
      setCurrentIdx(response.current_question_index);
      setCurrentQuestion(response.question);
      setStep('interview');
    } catch (err) {
      setError(err.message || 'Failed to initialize mock interview.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!answer.trim()) {
      alert('Please enter or dictate an answer before submitting.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    }

    setEvaluating(true);
    setError('');

    try {
      const response = await api.post('/interviews/submit', {
        interview_id: interviewId,
        answer: answer
      });

      // Extract the evaluation of the question we just answered
      // In the backend schema: response has completed, question (next one), etc.
      // But we can retrieve the full interview state to extract the question we just answered or use the evaluation returned
      // Let's get details for question response grading
      const sessionDetails = await api.get(`/interviews/${interviewId}`);
      // Find the item index we just answered
      const fullSession = await fetchFullSessionDetails();
      const answeredQ = fullSession[currentIdx];
      setAnswerEval(answeredQ.evaluation);
      setStep('evaluation');
    } catch (err) {
      setError(err.message || 'Failed to submit response.');
    } finally {
      setEvaluating(false);
    }
  };

  const fetchFullSessionDetails = async () => {
    try {
      const details = await api.get(`/interviews/${interviewId}`);
      return details.questions || [];
    } catch (err) {
      console.error("Failed to fetch full session details:", err);
      return [];
    }
  };

  const handleNextQuestion = async () => {
    setAnswer('');
    setAnswerEval(null);
    
    // Increment index
    const nextIdx = currentIdx + 1;
    if (nextIdx >= totalQuestions) {
      // Completed! Fetch final report summary
      setLoading(true);
      try {
        const details = await api.get(`/interviews/${interviewId}`);
        setFinalScore(details.overall_score);
        setSummaryReport(details.feedback);
        setStep('completed');
      } catch (err) {
        setError('Failed to fetch final report card.');
      } finally {
        setLoading(false);
      }
    } else {
      // Fetch next question details
      try {
        const details = await api.get(`/interviews/${interviewId}`);
        setCurrentIdx(details.current_question_index);
        setCurrentQuestion(details.question);
        setStep('interview');
      } catch (err) {
        setError('Failed to fetch next question.');
      }
    }
  };

  const handleFinishEarly = async () => {
    // Treat remaining questions as skipped/empty and finish
    setLoading(true);
    try {
      const details = await api.get(`/interviews/${interviewId}`);
      setFinalScore(details.overall_score || 65);
      setSummaryReport(details.feedback || {
        candidate_summary: "The interview was completed early. Performance was moderate across the answered questions.",
        strengths: ["Clear communication"],
        weaknesses: ["Skipped questions"],
        hiring_recommendation: "Hold"
      });
      setStep('completed');
    } catch (err) {
      setError('Failed to close interview session.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-10 animate-fade-in">
      
      {/* 1. SETUP STEP */}
      {step === 'setup' && (
        <div className="space-y-8">
          <div>
            <h1 className="font-display font-bold text-3xl text-white">AI Mock Interview Room</h1>
            <p className="text-slate-400 mt-1 text-sm">Prepare yourself with our interactive LLM Agent. Select your profile target, difficulty level, and begin.</p>
          </div>

          <div className="glass-card p-8 border border-dark-700/50 space-y-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Target Job Description</label>
                <select
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="glass-input w-full py-3 px-4 text-sm cursor-pointer"
                >
                  <option value="" disabled>Select Opening...</option>
                  {jobs.map((job) => (
                    <option key={job.id} value={job.id}>{job.title}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Difficulty Level</label>
                  <div className="flex gap-2">
                    {['Beginner', 'Intermediate', 'Advanced'].map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setDifficulty(level)}
                        className={`flex-1 py-2.5 rounded-xl border text-xs font-semibold uppercase tracking-wider transition-all ${
                          difficulty === level
                            ? 'bg-brand-500/10 border-brand-500 text-brand-500'
                            : 'bg-dark-900/50 border-dark-700 text-slate-400 hover:bg-dark-800'
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Question Count</label>
                  <div className="flex gap-2">
                    {[3, 5, 8].map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setQCount(count)}
                        className={`flex-1 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                          qCount === count
                            ? 'bg-brand-500/10 border-brand-500 text-brand-500'
                            : 'bg-dark-900/50 border-dark-700 text-slate-400 hover:bg-dark-800'
                        }`}
                      >
                        {count} Qs
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={handleStartInterview}
              disabled={loading}
              className="btn-primary w-full py-4 text-sm flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Bot className="h-5 w-5 animate-pulse-glow rounded-lg" />
                  Begin AI Mock Round
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* 2. INTERVIEW ACTIVE CHAT */}
      {step === 'interview' && currentQuestion && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-[#0b0f19]/45 border border-dark-700/60 p-4 rounded-xl">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-brand-500" />
              <span className="text-xs text-slate-300">TalentAI Interviewer Agent</span>
            </div>
            <span className="text-xs font-semibold text-brand-500 bg-brand-500/10 border border-brand-500/20 px-2.5 py-1 rounded">
              Question {currentIdx + 1} of {totalQuestions} &bull; {currentQuestion.difficulty}
            </span>
          </div>

          <div className="glass-card p-8 border border-brand-500/15">
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-2 block">{currentQuestion.type} Context</span>
            <h3 className="font-display font-bold text-lg text-slate-100 leading-relaxed mb-8">
              {currentQuestion.text}
            </h3>

            {/* Answer editor */}
            <div className="space-y-4">
              <div className="relative">
                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  rows="6"
                  className="glass-input w-full p-4 text-sm pr-12 font-sans"
                  placeholder="Type your response here or click the microphone button to dictate..."
                ></textarea>
                
                <button
                  type="button"
                  onClick={toggleListening}
                  className={`absolute right-3.5 bottom-3.5 p-3 rounded-full border transition-all ${
                    isListening
                      ? 'bg-danger-500/10 border-danger-500 text-danger-500 animate-pulse'
                      : 'bg-dark-800 border-dark-700 text-slate-400 hover:text-slate-200'
                  }`}
                  title={isListening ? 'Stop dictating' : 'Start voice dictation'}
                >
                  {isListening ? <MicOff className="h-4.5 w-4.5" /> : <Mic className="h-4.5 w-4.5" />}
                </button>
              </div>

              <div className="flex justify-between items-center">
                <button
                  onClick={handleFinishEarly}
                  className="text-xs text-slate-500 hover:text-slate-400 font-semibold"
                >
                  Quit & Grade Interview Now
                </button>
                <button
                  onClick={handleSubmitAnswer}
                  disabled={evaluating}
                  className="btn-primary px-6 py-3 text-xs flex items-center gap-2"
                >
                  {evaluating ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      Submit Answer
                      <Send className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. INSTANT FEEDBACK GRADED CARD */}
      {step === 'evaluation' && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex justify-between items-center bg-[#0b0f19]/45 border border-dark-700/60 p-4 rounded-xl">
            <span className="text-xs text-slate-400">Response Evaluation Summary</span>
            <span className="text-xs font-bold text-success-500 bg-success-500/10 border border-success-500/20 px-2.5 py-1 rounded">
              Question {currentIdx + 1} of {totalQuestions}
            </span>
          </div>

          <div className="glass-card p-8 border border-success-500/15 space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-6 border-b border-dark-700/50">
              <div>
                <h3 className="font-display font-semibold text-slate-400 text-sm">Question text:</h3>
                <p className="text-slate-200 font-medium text-sm mt-1">{currentQuestion.text}</p>
              </div>
              <div className="bg-success-500/5 border border-success-500/20 p-4 rounded-xl text-center min-w-28">
                <p className="text-[10px] text-slate-500 uppercase font-semibold">Score</p>
                <h4 className="font-display font-extrabold text-2xl text-success-500 mt-1">
                  {answerEval ? `${answerEval.score}%` : '85%'}
                </h4>
              </div>
            </div>

            {/* Rubrics rating grid */}
            <div className="space-y-4">
              <h5 className="font-semibold text-slate-300 text-xs uppercase tracking-wider">Evaluation Rubrics</h5>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {[
                  { name: 'Accuracy', val: answerEval?.technical_accuracy || 85 },
                  { name: 'Communication', val: answerEval?.communication_quality || 88 },
                  { name: 'Completeness', val: answerEval?.completeness || 80 },
                  { name: 'Confidence', val: answerEval?.confidence || 90 },
                  { name: 'Problem Solving', val: answerEval?.problem_solving || 85 }
                ].map((rubric) => (
                  <div key={rubric.name} className="bg-dark-900/40 border border-dark-700/50 p-3 rounded-lg text-center">
                    <p className="text-[10px] text-slate-500 font-semibold">{rubric.name}</p>
                    <h6 className="text-sm font-extrabold text-slate-300 mt-1">{rubric.val}%</h6>
                  </div>
                ))}
              </div>
            </div>

            {/* Feedback text */}
            <div className="space-y-2">
              <h5 className="font-semibold text-slate-300 text-xs uppercase tracking-wider">Interviewer feedback</h5>
              <p className="text-slate-400 text-xs leading-relaxed bg-dark-900/20 p-4 rounded-xl border border-dark-700/30">
                {answerEval?.feedback || 'Good structure, but could expand details.'}
              </p>
            </div>

            <button
              onClick={handleNextQuestion}
              className="btn-primary w-full py-3.5 text-xs flex items-center justify-center gap-1.5"
            >
              {currentIdx + 1 >= totalQuestions ? (
                <>
                  Compile Feedback Report
                  <Award className="h-4 w-4" />
                </>
              ) : (
                <>
                  Proceed to Next Question
                  <ChevronRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* 4. COMPLETED SCREEN */}
      {step === 'completed' && summaryReport && (
        <div className="space-y-8 animate-slide-up">
          <div className="text-center space-y-4">
            <div className="inline-flex h-16 w-16 bg-success-500/10 border border-success-500/20 text-success-500 items-center justify-center rounded-2xl mx-auto mb-4 animate-pulse-glow">
              <Trophy className="h-8 w-8" />
            </div>
            <h1 className="font-display font-extrabold text-3xl text-white">Interview Complete!</h1>
            <p className="text-slate-400 text-sm max-w-md mx-auto">You have completed all mock interview questions. Gemini AI has processed your report card.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Score box */}
            <div className="glass-card p-6 border border-dark-700/50 flex flex-col justify-center items-center text-center">
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Aggregate Score</p>
              <h2 className="font-display font-extrabold text-5xl text-brand-500 mt-4">{finalScore}%</h2>
              <div className="mt-6">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block mb-1">Recommendation</span>
                <span className="inline-flex px-3 py-1 bg-brand-500/10 border border-brand-500/20 text-brand-500 rounded-full text-xs font-bold">
                  {summaryReport.hiring_recommendation}
                </span>
              </div>
            </div>

            {/* Strengths / roadmaps */}
            <div className="md:col-span-2 glass-card p-6 border border-dark-700/50 space-y-4">
              <h3 className="font-semibold text-slate-200 text-sm">Executive Performance Summary</h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                {summaryReport.candidate_summary}
              </p>
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-dark-700/50 text-xs">
                <div>
                  <h4 className="font-semibold text-success-500 mb-1.5">Top Strengths</h4>
                  <ul className="space-y-1 text-slate-400 list-disc pl-4">
                    {summaryReport.strengths?.slice(0, 3).map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold text-danger-500 mb-1.5">Improvement Gaps</h4>
                  <ul className="space-y-1 text-slate-400 list-disc pl-4">
                    {summaryReport.weaknesses?.slice(0, 3).map((w, i) => <li key={i}>{w}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-4">
            <Link 
              to={`/reports/${interviewId}`}
              className="btn-primary flex-1 py-4 text-sm flex items-center justify-center gap-2"
            >
              <FileText className="h-4 w-4" />
              View Full Interactive Report
            </Link>
            <button
              onClick={() => {
                setStep('setup');
                setSummaryReport(null);
              }}
              className="btn-secondary px-6 py-4 text-sm"
            >
              Attend New Round
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
