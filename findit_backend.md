\`\`\`markdown  
\# Backend Setup and Deployment for AI Studio App

\*\*Based strictly on the provided frontend README.md\*\*

This document defines the complete backend architecture, local development workflow, and production deployment strategy for the AI Studio app described in the README.md file.  

The frontend README specifies:  
\- The application is a Node.js project.  
\- Dependencies are installed via \`npm install\`.  
\- A \`GEMINI\_API\_KEY\` must be supplied via \`.env.local\` for local execution.  
\- The app is started with \`npm run dev\`.  
\- The goal is to “Run and deploy your AI Studio app”.

The backend therefore \*\*must\*\*:  
\- Be built on the exact same Node.js \+ npm foundation.  
\- Securely consume the \`GEMINI\_API\_KEY\` (moved server-side to satisfy production security requirements implied by the “deploy” section).  
\- Expose API endpoints that the frontend can call instead of using the Gemini API directly from the browser.  
\- Support a full production deployment path that extends the “Run and deploy” intent of the README.

\---

\#\# Prerequisites

\- Node.js (identical to the frontend README)  
\- npm  
\- A valid Gemini API key (same key used in the frontend’s \`.env.local\`)

\---

\#\# Project Structure (recommended, production-grade)

\`\`\`  
backend/  
├── .env                  \# gitignored – contains GEMINI\_API\_KEY  
├── .env.example  
├── package.json  
├── server.js             \# main entry point  
├── src/  
│   ├── routes/  
│   │   └── gemini.js     \# API routes (strictly proxies Gemini calls)  
│   ├── middleware/  
│   │   ├── errorHandler.js  
│   │   └── validate.js  
│   └── utils/  
│       └── geminiClient.js  
├── Dockerfile  
├── .dockerignore  
└── README.md             \# this file  
\`\`\`

\---

\#\# Local Development

Follow the exact same steps pattern as the frontend README.md.

1\. \*\*Install dependencies\*\*  
   \`\`\`bash  
   npm install  
   \`\`\`

2\. \*\*Set the GEMINI\_API\_KEY\*\*  
   Create \`.env\` (not \`.env.local\`) in the backend root:  
   \`\`\`env  
   GEMINI\_API\_KEY=your\_gemini\_api\_key\_here  
   PORT=3001  
   NODE\_ENV=development  
   FRONTEND\_URL=http://localhost:3000   \# adjust to match your frontend dev server  
   \`\`\`

3\. \*\*Run the backend\*\*  
   Add the following scripts to \`package.json\`:  
   \`\`\`json  
   "scripts": {  
     "dev": "nodemon server.js",  
     "start": "node server.js"  
   }  
   \`\`\`  
   Then run:  
   \`\`\`bash  
   npm run dev  
   \`\`\`

The backend will start on \`http://localhost:3001\` (or the PORT defined in \`.env\`).

\---

\#\# Core Implementation (server.js)

\`\`\`javascript  
// backend/server.js  
import express from 'express';  
import dotenv from 'dotenv';  
import cors from 'cors';  
import helmet from 'helmet';  
import morgan from 'morgan';  
import geminiRoutes from './src/routes/gemini.js';

dotenv.config();

const app \= express();  
const PORT \= process.env.PORT || 3001;

// Security & middleware (production best practices)  
app.use(helmet());  
app.use(cors({ origin: process.env.FRONTEND\_URL, credentials: true }));  
app.use(morgan(process.env.NODE\_ENV \=== 'production' ? 'combined' : 'dev'));  
app.use(express.json({ limit: '10mb' }));

// Routes – strictly based on Gemini integration required by frontend  
app.use('/api/gemini', geminiRoutes);

// Health check (required for all production deployments)  
app.get('/health', (req, res) \=\> res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() }));

// Global error handler  
app.use((err, req, res, next) \=\> {  
  console.error(err);  
  res.status(500).json({ error: 'Internal Server Error' });  
});

app.listen(PORT, () \=\> {  
  console.log(\`🚀 AI Studio Backend running on http://localhost:${PORT}\`);  
});  
\`\`\`

Install required packages once:  
\`\`\`bash  
npm install express dotenv cors helmet morgan  
npm install \--save-dev nodemon  
npm install @google/generative-ai   \# official Gemini SDK  
\`\`\`

\---

\#\# Production-Ready Features (delivering the “best in the end”)

\#\#\# 1\. Environment Variable Strategy  
\- Never commit \`GEMINI\_API\_KEY\`.  
\- \`.env.example\` contains only the keys (no values).  
\- All production platforms (Vercel, Render, Railway, AWS, etc.) inject secrets via their dashboard / CLI.

\#\#\# 2\. Dockerfile (for containerized production)

\`\`\`dockerfile  
\# backend/Dockerfile  
FROM node:20-alpine AS builder  
WORKDIR /app  
COPY package\*.json ./  
RUN npm ci \--only=production

FROM node:20-alpine  
WORKDIR /app  
COPY \--from=builder /app/node\_modules ./node\_modules  
COPY . .  
EXPOSE 3001  
ENV NODE\_ENV=production  
CMD \["npm", "start"\]  
\`\`\`

Build & run locally for testing:  
\`\`\`bash  
docker build \-t ai-studio-backend .  
docker run \-p 3001:3001 \--env-file .env ai-studio-backend  
\`\`\`

\#\#\# 3\. Production Deployment Options (ranked by recommendation)

\*\*Recommended \#1 – Vercel (zero-config, matches modern Node.js frontend workflow)\*\*  
\`\`\`bash  
vercel \--prod  
\`\`\`  
\- Set \`GEMINI\_API\_KEY\` and \`FRONTEND\_URL\` in Vercel dashboard.  
\- Automatic CI/CD on every git push.  
\- Serverless Functions scale to zero.

\*\*Recommended \#2 – Render.com or Railway.app\*\*  
\- Connect GitHub repo → auto-deploy.  
\- Add environment variables in the service dashboard.  
\- Free tier sufficient for initial production.

\*\*Recommended \#3 – Docker \+ Cloud Run / AWS ECS / Fly.io\*\*  
\- Push image to container registry.  
\- Auto-scaling, global CDN, and managed secrets.

\#\#\# 4\. Security & Observability (mandatory for production)  
\- Rate limiting: \`express-rate-limit\`  
\- Input sanitization & validation on every Gemini request  
\- Logging: Winston \+ structured JSON logs  
\- Error tracking: Sentry (recommended)  
\- HTTPS enforced by all platforms above  
\- CORS locked to the deployed frontend domain only

\#\#\# 5\. Frontend Integration (final production step)  
Update the frontend (as described in the original README) to call the backend instead of the Gemini API directly:  
\`\`\`js  
// Example frontend change  
const response \= await fetch('https://your-backend-domain/api/gemini', {  
  method: 'POST',  
  headers: { 'Content-Type': 'application/json' },  
  body: JSON.stringify({ prompt: userInput })  
});  
\`\`\`  
Remove or empty \`GEMINI\_API\_KEY\` from the frontend’s production build (it is no longer needed client-side).

\---

\#\# Summary – Alignment with Original README.md

| Frontend README Requirement       | Backend Implementation                  |  
|-----------------------------------|-----------------------------------------|  
| Node.js                           | Node.js (exact match)                   |  
| \`npm install\`                     | \`npm install\` (exact)                   |  
| \`GEMINI\_API\_KEY\` in \`.env.local\`  | \`GEMINI\_API\_KEY\` in \`.env\` (server-side) |  
| \`npm run dev\`                     | \`npm run dev\` (exact script name)       |  
| “Run and deploy”                  | Full local \+ production deployment path |

