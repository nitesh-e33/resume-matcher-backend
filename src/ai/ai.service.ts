import { Injectable } from '@nestjs/common';
import Groq from 'groq-sdk';

interface MatchResult {
  score: number;
  strengths: string[];
  gaps: string[];
  summary: string;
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
