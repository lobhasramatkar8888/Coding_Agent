import * as vscode from 'vscode';
import OpenAI from 'openai';

export function activate(context: vscode.ExtensionContext) {

    // 1. Retrieve the API Key from Environment or Settings
    const apiKey = process.env.lobhas_code_agent || vscode.workspace.getConfiguration('llamaAgent').get<string>('apiKey');

    // 2. Initialize the OpenAI Client configured for Groq
    const groq = new OpenAI({
        baseURL: 'https://api.groq.com/openai/v1',
        apiKey: apiKey || ''
    });

    // 3. Define the Chat Request Handler
    const handler: vscode.ChatRequestHandler = async (
        request: vscode.ChatRequest,
        context: vscode.ChatContext,
        stream: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ) => {

        if (!apiKey) {
            stream.markdown('❌ **Error:** Groq API Key not found! Please check your `lobhas_code_agent` environment variable or extension settings.');
            return;
        }

        try {
            // Show a progress status message
            stream.progress("Llama 3 is generating response...");

            // Call Groq API with streaming enabled
            const responseStream = await groq.chat.completions.create({
                model: 'llama-3.1-8b-instant',
                messages: [
                    {
                        role: 'system',
                        content: `You are an expert AI coding assistant. 
Follow these constraints strictly:
1. Output ONLY the raw code required for the active file.
2. DO NOT include markdown code block syntax (like \`\`\`python or \`\`\`).
3. DO NOT include explanations, installation steps, terminal commands, or conversational text.
4. If writing web server code (like Flask), write it in a clean, self-contained single-file manner (e.g., using render_template_string instead of requiring external folders, unless instructed otherwise).`
                    },
                    {
                        role: 'user',
                        content: request.prompt
                    }
                ],
                temperature: 0.2,
                stream: true // Stream tokens directly into VS Code chat
            });

            // Stream response chunks live into the VS Code Chat panel
            for await (const chunk of responseStream) {
                const content = chunk.choices[0]?.delta?.content || '';
                if (content) {
                    stream.markdown(content);
                }
            }

        } catch (error: any) {
            stream.markdown(`❌ **Groq API Error:** ${error.message}`);
        }
    };

    // 4. Register the Chat Participant with the ID from package.json
    const agent = vscode.chat.createChatParticipant('lobhas-code-assistant.chat', handler);

    context.subscriptions.push(agent);
}

export function deactivate() {}