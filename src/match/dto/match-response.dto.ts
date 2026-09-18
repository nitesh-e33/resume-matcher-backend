export class MatchResponseDto {
  id: string;
  score: number;
  strengths: string[];
  gaps: string[];
  summary: string;

  constructor(
    id: string,
    score: number,
    reasoning: { strengths: string[]; gaps: string[]; summary: string },
  ) {
    this.id = id;
    this.score = score;
    this.strengths = reasoning.strengths;
    this.gaps = reasoning.gaps;
    this.summary = reasoning.summary;
  }
}
