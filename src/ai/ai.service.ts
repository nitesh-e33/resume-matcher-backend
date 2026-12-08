import { Injectable } from '@nestjs/common';
import Groq from 'groq-sdk';

interface MatchResult {
  score: number;
  strengths: string[];
  gaps: string[];
  summary: string;
}

export interface ResumeSuggestions {
  missingKeywords: string[];
  improvementTips: string[];
  overallAdvice: string;
}

export interface CoverLetterResult {
  subject: string;
  coverLetter: string;
  highlights: string[];
}

export interface BulletRewriteResult {
  bullets: {
    original: string;
    improved: string;
    reason: string;
  }[];
}

export interface InterviewPrepResult {
  questions: {
    question: string;
    focusArea: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    samplePoints: string[];
  }[];
}

export interface InterviewEvaluationResult {
  score: number;
  feedback: string;
  improvedAnswer: string;
}

@Injectable()
export class AiService {
  private groq: Groq;

  constructor() {
    this.groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }

  private async callJsonPrompt<T>(prompt: string): Promise<T> {
    return this.callWithRetry<T>(async () => {
      const completion = await this.groq.chat.completions.create({
        model: 'openai/gpt-oss-120b',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
      });

      const rawOutput = completion.choices[0]?.message?.content ?? '';
      return JSON.parse(rawOutput) as T;
    });
  }

  async matchResumeToJD(
    resumeText: string,
    jobDescriptionText: string,
  ): Promise<MatchResult> {
    const prompt = `
You are a resume matching assistant. Compare the resume against the job description.
Return ONLY valid JSON, no extra text, no markdown formatting, in this exact format:
{
  "score": <number 0-100>,
  "strengths": ["...", "..."],
  "gaps": ["...", "..."],
  "summary": "one line verdict"
}

Job Description:
${jobDescriptionText}

Resume:
${resumeText}
`;
    return this.callJsonPrompt<MatchResult>(prompt);
  }

  private async callWithRetry<T>(
    fn: () => Promise<T>,
    retries = 4,
    delay = 2000,
  ): Promise<T> {
    for (let i = 0; i < retries; i++) {
      try {
        return await fn();
      } catch (err: unknown) {
        const status = (err as { status?: number }).status;
        const isRetryable = status === 503 || status === 429;
        if (isRetryable && i < retries - 1) {
          await new Promise((res) => setTimeout(res, delay));
          delay *= 1.5;
        } else {
          throw err;
        }
      }
    }
    throw new Error('Retry failed');
  }

  async generateResumeSuggestions(
    resumeText: string,
    jobDescriptionText: string,
  ): Promise<ResumeSuggestions> {
    const prompt = `
You are a career coach helping a candidate improve their resume for a specific job.
Compare the resume against the job description and give constructive, actionable feedback.
Return ONLY valid JSON, no extra text, in this exact format:
{
  "missingKeywords": ["...", "..."],
  "improvementTips": ["...", "..."],
  "overallAdvice": "2-3 sentence summary of what to prioritize"
}

Guidelines:
- missingKeywords: important skills/terms from the JD not found in the resume
- improvementTips: specific, actionable suggestions (e.g. "Quantify your impact in the X project", "Add a section for Y skill")
- Keep it constructive and specific, not generic

Job Description:
${jobDescriptionText}

Resume:
${resumeText}
`;
    return this.callJsonPrompt<ResumeSuggestions>(prompt);
  }

  async generateJobDescription(
    title: string,
    keySkills: string,
    experienceLevel?: string,
  ): Promise<string> {
    const prompt = `
You are an expert recruiter writing a professional job description.
Write a complete, well-structured job description based on the details below.

Job Title: ${title}
Key Skills/Requirements: ${keySkills}
${experienceLevel ? `Experience Level: ${experienceLevel}` : ''}

Include these sections naturally in the text:
- A brief role overview (2-3 sentences)
- Key responsibilities (bullet points)
- Required skills and qualifications (bullet points)
- Nice-to-have skills if relevant

Write it as plain text (no markdown symbols like # or **), ready to be used directly as a job posting.
Keep it professional, clear, and around 200-300 words.
`;

    return this.callWithRetry<string>(async () => {
      const completion = await this.groq.chat.completions.create({
        model: 'openai/gpt-oss-120b',
        messages: [{ role: 'user', content: prompt }],
      });

      return completion.choices[0]?.message?.content ?? '';
    });
  }

  async askAboutResume(resumeText: string, question: string): Promise<string> {
    const prompt = `
You are an assistant helping a recruiter understand a candidate's resume.
Answer the question using ONLY the information present in the resume text below.
If the answer is not clearly present in the resume, say so honestly — do not guess or make up information.
Keep the answer concise (2-4 sentences).

Resume:
${resumeText}

Question: ${question}
`;

    return this.callWithRetry<string>(async () => {
      const completion = await this.groq.chat.completions.create({
        model: 'openai/gpt-oss-120b',
        messages: [{ role: 'user', content: prompt }],
      });

      return completion.choices[0]?.message?.content ?? '';
    });
  }

  async generateCoverLetter(
    resumeText: string,
    jobDescriptionText: string,
    candidateName?: string,
    tone = 'professional',
  ): Promise<CoverLetterResult> {
    const prompt = `
You are an expert career strategist writing a tailored cover letter for a candidate.
Write a compelling, authentic cover letter connecting the candidate's real background in the resume to the job description.
Tone: ${tone}.
${candidateName ? `Candidate Name: ${candidateName}` : ''}

Return ONLY valid JSON in this exact format:
{
  "subject": "Application for <Role Title> - <Candidate Name or Applicant>",
  "coverLetter": "Full formatted plain-text cover letter with paragraphs (use \\n\\n between paragraphs)",
  "highlights": ["key alignment point 1", "key alignment point 2", "key alignment point 3"]
}

Job Description:
${jobDescriptionText}

Resume:
${resumeText}
`;
    return this.callJsonPrompt<CoverLetterResult>(prompt);
  }

  async rewriteResumeBullets(
    resumeText: string,
    jobDescriptionText: string,
  ): Promise<BulletRewriteResult> {
    const prompt = `
You are a senior resume editor. Identify 4 to 5 bullet points or experience statements from the candidate's resume that could be stronger and better tailored to the target job description.
Rewrite each one with stronger action verbs, JD-relevant keywords, and clear impact framing (do not invent fake metrics — use realistic placeholders like [X%] only if needed, or focus on concrete engineering/domain clarity).

Return ONLY valid JSON in this exact format:
{
  "bullets": [
    {
      "original": "original snippet or weak bullet from resume",
      "improved": "stronger, ATS-aligned rewritten bullet",
      "reason": "1 concise sentence explaining why this is stronger for the role"
    }
  ]
}

Job Description:
${jobDescriptionText}

Resume:
${resumeText}
`;
    return this.callJsonPrompt<BulletRewriteResult>(prompt);
  }

  async generateInterviewPrep(
    resumeText: string,
    jobDescriptionText: string,
  ): Promise<InterviewPrepResult> {
    const prompt = `
You are a technical hiring manager preparing targeted interview questions for a candidate based on their resume and the job description.
Generate 6 realistic questions (mixing technical depth, architecture/problem-solving, and resume-gap probing).

Return ONLY valid JSON in this exact format:
{
  "questions": [
    {
      "question": "Clear, specific interview question",
      "focusArea": "e.g. System Design / Backend / Gap Probing / Behavioral",
      "difficulty": "Easy" | "Medium" | "Hard",
      "samplePoints": ["Strong point to mention 1", "Strong point to mention 2"]
    }
  ]
}

Job Description:
${jobDescriptionText}

Resume:
${resumeText}
`;
    return this.callJsonPrompt<InterviewPrepResult>(prompt);
  }

  async evaluateInterviewAnswer(
    question: string,
    answer: string,
    jobDescriptionText: string,
  ): Promise<InterviewEvaluationResult> {
    const prompt = `
You are an experienced interviewer evaluating a candidate's practice answer for a role.
Return ONLY valid JSON in this exact format:
{
  "score": <number 0-100>,
  "feedback": "2-3 sentences of constructive feedback on clarity, depth, and relevance",
  "improvedAnswer": "A concise, strong example answer the candidate can learn from"
}

Job Description:
${jobDescriptionText}

Interview Question:
${question}

Candidate Answer:
${answer}
`;
    return this.callJsonPrompt<InterviewEvaluationResult>(prompt);
  }
}
