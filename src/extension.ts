import * as vscode from 'vscode';
import OpenAI from 'openai';

export function activate(context: vscode.ExtensionContext) {

    const apiKey = process.env.lobhas_code_agent || vscode.workspace.getConfiguration('llamaAgent').get<string>('apiKey');

    const groq = new OpenAI({
        baseURL: 'https://api.groq.com/openai/v1',
        apiKey: apiKey || ''
    });

    // Chat Participant Handler (@lobhas)
    const chatHandler: vscode.ChatRequestHandler = async (request, context, stream, token) => {
        if (!apiKey) {
            stream.markdown('❌ **Error:** Groq API Key missing! Set `lobhas_code_agent` environment variable.');
            return;
        }

        try {
            const editor = vscode.window.activeTextEditor;
            
            // 1. Read existing code from active editor (or selected text)
            let existingCode = "";
            let fileName = "file";
            
            if (editor) {
                const selection = editor.document.getText(editor.selection);
                existingCode = selection.trim().length > 0 ? selection : editor.document.getText();
                fileName = editor.document.fileName.split(/[\\/]/).pop() || "file";
            }

            stream.progress(`Llama 3 is analyzing ${fileName} and preparing edits...`);

            // 2. Build system prompt with Context awareness
            const systemPrompt = `You are an expert AI software engineer. 
Your job is to generate or update code based on the user's prompt and any existing code provided.

STRICT CONSTRAINTS:
1. Output ONLY valid, updated, executable code for the file.
2. DO NOT include markdown code blocks (like \`\`\`python).
3. DO NOT include explanations, preambles, or conversational text.
4. If existing code is provided, modify and return the updated version seamlessly.`;

            // 3. Combine request with active file context
            const userContent = existingCode 
                ? `Existing Code in ${fileName}:\n\n${existingCode}\n\nTask: ${request.prompt}`
                : request.prompt;

            const response = await groq.chat.completions.create({
                model: 'llama-3.1-8b-instant',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userContent }
                ],
                temperature: 0.2
            });

            const updatedCode = response.choices[0].message.content || '';

            // 4. Overwrite/Edit active document directly
            if (editor) {
                await editor.edit(editBuilder => {
                    const fullRange = new vscode.Range(
                        editor.document.positionAt(0),
                        editor.document.positionAt(editor.document.getText().length)
                    );
                    
                    // Replace active selection if user highlighted code, otherwise replace whole file
                    if (!editor.selection.isEmpty) {
                        editBuilder.replace(editor.selection, updatedCode);
                    } else {
                        editBuilder.replace(fullRange, updatedCode);
                    }
                });
                stream.markdown(`✅ **Modified ${fileName} successfully!**`);
            } else {
                stream.markdown(updatedCode);
            }

        } catch (error: any) {
            stream.markdown(`❌ **Groq API Error:** ${error.message}`);
        }
    };

    const chatAgent = vscode.chat.createChatParticipant('lobhas-code-assistant.chat', chatHandler);
    context.subscriptions.push(chatAgent);
}

export function deactivate() {}