import * as vscode from 'vscode';
import OpenAI from 'openai';

export function activate(context: vscode.ExtensionContext) {

    const apiKey = process.env.lobhas_code_agent || vscode.workspace.getConfiguration('llamaAgent').get<string>('apiKey');

    const groq = new OpenAI({
        baseURL: 'https://api.groq.com/openai/v1',
        apiKey: apiKey || ''
    });

    const handler: vscode.ChatRequestHandler = async (
        request: vscode.ChatRequest,
        context: vscode.ChatContext,
        stream: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ) => {

        if (!apiKey) {
            stream.markdown('❌ **Error:** Groq API Key not found! Check `lobhas_code_agent` environment variable.');
            return;
        }

        try {
            stream.progress("Llama 3 is writing code directly into your editor...");

            // Get active editor
            const editor = vscode.window.activeTextEditor;

            const response = await groq.chat.completions.create({
                model: 'llama-3.1-8b-instant',
                messages: [
                    {
                        role: 'system',
                        content: `You are an expert AI coding assistant. Output ONLY raw executable code. DO NOT include markdown formatting or explanations.`
                    },
                    {
                        role: 'user',
                        content: request.prompt
                    }
                ],
                temperature: 0.2
            });

            const generatedCode = response.choices[0].message.content || '';

            // 1. Insert code directly into the active editor
            if (editor) {
                await editor.edit(editBuilder => {
                    if (editor.selection.isEmpty) {
                        editBuilder.insert(editor.selection.active, generatedCode);
                    } else {
                        editBuilder.replace(editor.selection, generatedCode);
                    }
                });
                stream.markdown('✅ Code inserted directly into active file!');
            } else {
                // Fallback to chat output if no file is focused
                stream.markdown('```python\n' + generatedCode + '\n```');
            }

        } catch (error: any) {
            stream.markdown(`❌ **Groq API Error:** ${error.message}`);
        }
    };

    const agent = vscode.chat.createChatParticipant('lobhas-code-assistant.chat', handler);
    context.subscriptions.push(agent);
}

export function deactivate() {}