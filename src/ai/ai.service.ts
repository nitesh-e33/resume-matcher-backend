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

@Injectable()
export class AiService {
  private groq: Groq;

  constructor() {
    this.groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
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

    return this.callWithRetry<MatchResult>(async () => {
      const completion = await this.groq.chat.completions.create({
        model: 'openai/gpt-oss-120b',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' }, // Groq structured JSON support karta hai
      });

      const rawOutput = completion.choices[0]?.message?.content ?? '';
      return JSON.parse(rawOutput) as MatchResult;
    });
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

    return this.callWithRetry<ResumeSuggestions>(async () => {
      const completion = await this.groq.chat.completions.create({
        model: 'openai/gpt-oss-120b',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
      });

      const rawOutput = completion.choices[0]?.message?.content ?? '';
      return JSON.parse(rawOutput) as ResumeSuggestions;
    });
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
}

// import { Injectable } from '@nestjs/common';
// import { GoogleGenerativeAI } from '@google/generative-ai';

// interface MatchResult {
//   score: number;
//   strengths: string[];
//   gaps: string[];
//   summary: string;
// }

// @Injectable()
// export class AiService {
//   private genAI: GoogleGenerativeAI;

//   constructor() {
//     this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? '');
//   }

//   async matchResumeToJD(
//     resumeText: string,
//     jobDescriptionText: string,
//   ): Promise<MatchResult> {
//     const prompt = `
// You are a resume matching assistant. Compare the resume against the job description.
// Return ONLY valid JSON, no extra text, no markdown formatting, in this exact format:
// {
//   "score": <number 0-100>,
//   "strengths": ["...", "..."],
//   "gaps": ["...", "..."],
//   "summary": "one line verdict"
// }

// Job Description:
// ${jobDescriptionText}

// Resume:
// ${resumeText}
// `;

//     return this.callWithRetry<MatchResult>(async () => {
//       const model = this.genAI.getGenerativeModel({
//         model: 'gemini-flash-latest',
//       });
//       const result = await model.generateContent(prompt);
//       const rawOutput = result.response.text();
//       const cleaned = rawOutput.replace(/```json|```/g, '').trim();
//       return JSON.parse(cleaned) as MatchResult;
//     });
//   }
// }
