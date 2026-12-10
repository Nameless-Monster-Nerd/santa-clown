# Santa Clown

A cheeky Santa clown who chats like a pocket psychologist. He guesses what's on your mind, tells terrible jokes, and his SVG face changes with his mood. The AI model runs in your browser, with no server or API key.

## Run

```bash
bun install
bun dev
```

Open http://localhost:3000. Desktop Chrome or Edge is best: the model needs WebGPU and downloads about 880 MB the first time.

## Save chats (optional)

1. In Supabase, run `supabase/schema.sql` and turn on anonymous sign-ins.
2. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.

Without this, nothing is saved and the chat still works.

Santa Clown is a comedy character, not a therapist.
