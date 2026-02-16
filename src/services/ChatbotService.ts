import { GoogleGenerativeAI } from '@google/generative-ai';
import { PrismaClient } from '@prisma/client';

if (!process.env.GEMINI_API_KEY) {
  throw new Error('GEMINI_API_KEY is not configured');
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const prisma = new PrismaClient();

const truncate = (text = '', len = 500) =>
  text.length > len ? text.slice(0, len) + '...' : text;

export class ChatbotService {
  static async processQuery({ message, userId }: { message: string; userId: string }) {
    const datasets = await prisma.datasetAnalysis.findMany({
      orderBy: { uploadedAt: 'desc' },
      take: 5,
    });

    const datasetContext = datasets.map((ds, i) => `
Dataset ${i + 1}: ${ds.fileName}
Type: ${ds.fileType}
Rows: ${ds.rowCount}
Summary: ${truncate(ds.summary)}
Metrics: ${JSON.stringify(ds.metrics ?? {})}
Insights: ${JSON.stringify(ds.insights ?? {})}
`).join('\n---\n');

    const prompt = `
You are an AI assistant for a pharmaceutical inventory system.

Datasets:
${datasetContext || 'No datasets available.'}

User Question:
"${message}"

Give accurate, data-driven answers.
`;

    const model = genAI.getGenerativeModel({
      model: 'models/gemini-1.5-pro',
    });

    const result = await model.generateContent(prompt);
    const aiResponse = result.response.text();

    await prisma.chatMessage.create({
      data: {
        userId,
        message,
        response: aiResponse,
        datasetIds: datasets.map(d => d.id),
      },
    });

    return {
      response: aiResponse,
      datasetIds: datasets.map(d => d.id),
    };
  }
}
