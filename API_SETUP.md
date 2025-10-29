# AI Recruiter - Environment Setup

## API Key Configuration

To fix the "API Quota Exceeded" issue, you need to set up your Gemini API key properly:

### Option 1: Environment Variable (Recommended)

1. Create a `.env.local` file in the project root:
```bash
VITE_GEMINI_API_KEY=your_actual_gemini_api_key_here
```

2. Get a new API key from [Google AI Studio](https://aistudio.google.com/)

3. Replace `your_actual_gemini_api_key_here` with your new API key

### Option 2: Direct Code Update

If you prefer to keep the API key in code, replace the key in `src/services/geminiService.ts`:

```typescript
const API_KEY = 'your_new_gemini_api_key_here';
```

## Getting a New Gemini API Key

1. Visit [Google AI Studio](https://aistudio.google.com/)
2. Sign in with your Google account
3. Click "Get API Key" 
4. Create a new API key
5. Copy the key and use it in your application

## Current Quota Limits

- **Free Tier**: 50 requests/day
- **Paid Tier**: Higher limits available

## Fallback System

The application already has a fallback system that uses pre-defined questions when the API quota is exceeded, so interviews can still continue.
