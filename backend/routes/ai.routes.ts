import { Router, Request, Response } from 'express';
import { aiQueryLimit } from '../middlewares/rateLimit.middleware';

/** Conversation ids are server-made UUIDs; anything else is refused (no guessable ids like "1"). */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
import { askFoodSafetyAdvisor } from '../services/ai.service';
import { getChatMessages, saveChatMessage } from '../services/chat.service';
import { randomUUID } from 'crypto';

export const aiRouter = Router();

// POST /api/ai/query
aiRouter.post('/query', aiQueryLimit, async (req: Request, res: Response) => {
  try {
    const { query, conversationId: requestedConversationId, visitorName, intent } = req.body;
    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      return res.status(400).json({ error: 'Query parameter is required' });
    }

    const conversationId = typeof requestedConversationId === 'string' && UUID_RE.test(requestedConversationId.trim())
      ? requestedConversationId.trim()
      : randomUUID();
    const cleanedName = typeof visitorName === 'string' ? visitorName.trim().slice(0, 80) : undefined;
    const cleanedQuery = query.trim().slice(0, 2000);

    await saveChatMessage({ conversationId, visitorName: cleanedName, role: 'visitor', content: cleanedQuery });

    const answer = intent === 'name'
      ? `Thanks, ${cleanedName || cleanedQuery}. What would you like help with today—FSSAI licensing, an audit standard, training, or plant hygiene?`
      : await askFoodSafetyAdvisor(cleanedQuery, cleanedName);
    await saveChatMessage({ conversationId, visitorName: cleanedName, role: 'advisor', content: answer });

    return res.json({
      success: true,
      conversationId,
      query: cleanedQuery,
      answer,
      timestamp: new Date().toISOString(),
      advisor: {
        name: 'ESSOR Compliance Assistant',
        title: 'AI assistant for food safety, FSSAI & audits',
        avatar: null
      }
    });
  } catch (err: any) {
    console.error('[AI Route] Error handling query:', err);
    return res.status(500).json({ 
      error: 'Failed to process AI query',
      message: 'The advisor is temporarily unavailable. Please try again in a moment.'
    });
  }
});

// Retrieve a single visitor's saved conversation for this browser session.
aiRouter.get('/conversations/:conversationId', async (req: Request, res: Response) => {
  if (!UUID_RE.test(req.params.conversationId || '')) {
    return res.status(404).json({ error: 'Conversation not found' });
  }
  try {
    const messages = await getChatMessages(req.params.conversationId);
    return res.json({ success: true, messages });
  } catch (err: any) {
    console.error('[AI Route] Error loading conversation:', err);
    return res.status(500).json({ error: 'Failed to retrieve conversation' });
  }
});
