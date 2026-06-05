import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(cors());
app.use(express.json());

app.use('/img', express.static(join(__dirname, 'img')));

app.get('/', (req, res) => {
  res.sendFile(join(__dirname, 'index.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(join(__dirname, 'exit-interview-dashboard.html'));
});

const RETELL_API_KEY = process.env.RETELL_API_KEY;
const AGENT_ID = process.env.RETELL_AGENT_ID;

// ── INTERVIEW CONFIG (injected as dynamic variables on every call) ──
const JOB_ROLE = 'Customer Support Manager';

const JOB_ROLE_SKILLS =
  'Customer Service (Support) |*| Communication |*| Problem Solving |*| Empathy |*| CRM / Ticketing Tools';

const AI_INTERVIEW_SKILLS = [
  {
    AIInterviewSkillId: 801,
    SkillName: 'Customer Service',
    RequiredProficiency: 2,
    Questions: [
      { Question: "A customer reaches out frustrated because their issue hasn't been resolved after two previous contacts. Walk me through how you would handle this conversation from start to finish.", AIInterviewQuestionId: 7, status: 0, HasChanged: false, order: 1 },
      { Question: "How do you decide when to resolve a customer's issue yourself versus escalating it to a senior team member or another department?", AIInterviewQuestionId: 8, status: 0, HasChanged: false, order: 2 },
    ],
    status: 0, order: 1, HasChanged: false,
  },
  {
    AIInterviewSkillId: 802,
    SkillName: 'Communication',
    RequiredProficiency: 2,
    Questions: [
      { Question: 'How would you explain a technical fix to a customer who is not tech-savvy without making them feel talked down to?', AIInterviewQuestionId: 9, status: 0, HasChanged: false, order: 1 },
      { Question: 'What is the difference in how you would communicate with a customer over live chat versus a phone call?', AIInterviewQuestionId: 10, status: 0, HasChanged: false, order: 2 },
    ],
    status: 0, order: 2, HasChanged: false,
  },
  {
    AIInterviewSkillId: 803,
    SkillName: 'Problem Solving',
    RequiredProficiency: 2,
    Questions: [
      { Question: 'A customer describes a problem but you are not sure what is actually causing it. What steps would you take to identify the root cause before offering a solution?', AIInterviewQuestionId: 11, status: 0, HasChanged: false, order: 1 },
      { Question: "If you don't know the answer to a customer's question and can't reach anyone to help, what would you do?", AIInterviewQuestionId: 12, status: 0, HasChanged: false, order: 2 },
    ],
    status: 0, order: 3, HasChanged: false,
  },
  {
    AIInterviewSkillId: 804,
    SkillName: 'Empathy',
    RequiredProficiency: 2,
    Questions: [
      { Question: 'Tell me about a time you had to deal with someone who was upset or angry. How did you respond, and what was the outcome?', AIInterviewQuestionId: 13, status: 0, HasChanged: false, order: 1 },
    ],
    status: 0, order: 4, HasChanged: false,
  },
  {
    AIInterviewSkillId: 805,
    SkillName: 'CRM / Ticketing Tools',
    RequiredProficiency: 2,
    Questions: [
      { Question: "Have you used any tools to track tasks, requests, or customer information before? How would you make sure a customer's issue is logged accurately so the next person can pick it up easily?", AIInterviewQuestionId: 14, status: 0, HasChanged: false, order: 1 },
    ],
    status: 0, order: 5, HasChanged: false,
  },
];

app.post('/start-call', async (req, res) => {
  const { employee_name } = req.body;

  if (!employee_name || !employee_name.trim()) {
    return res.status(400).json({ error: 'employee_name is required' });
  }

  try {
    const response = await fetch('https://api.retellai.com/v2/create-web-call', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RETELL_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        agent_id: AGENT_ID,
        retell_llm_dynamic_variables: {
          employee_name: employee_name.trim(),
          job_role: JOB_ROLE,
          job_role_skills: JOB_ROLE_SKILLS,
          ai_interview_skills: JSON.stringify(AI_INTERVIEW_SKILLS),
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Retell API error:', response.status, errorText);
      return res.status(response.status).json({ error: 'Failed to create call', detail: errorText });
    }

    const data = await response.json();
    return res.json({
      access_token: data.access_token,
      call_id: data.call_id,
    });
  } catch (err) {
    console.error('Server error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Pricing Interview server running on http://localhost:${PORT}`));
