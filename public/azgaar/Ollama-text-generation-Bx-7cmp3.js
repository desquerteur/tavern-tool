var e=`## What is Ollama?\r
\r
Ollama is a free program that lets you run AI models directly on your computer. This means:\r
- **No internet required** - Works offline\r
- **No monthly fees** - Completely free to use\r
- **Private** - Your data stays on your computer\r
- **Fast** - No waiting for online services\r
\r
Think of it like having your own personal AI generator living on your computer!\r
\r
## Step 1: Download and Install Ollama\r
\r
1. Go to [ollama.com](https://ollama.com/)\r
2. Click the download button and select your system (Windows, Mac, or Linux)\r
3. Run the downloaded file and follow the installation steps\r
4. That's it! Ollama is now installed.\r
\r
## Step 2: Download an AI Model\r
\r
After installing Ollama, you need to download an AI model (think of it as the "brain" for your AI):\r
\r
1. **Open Command Prompt** (Windows) or **Terminal** (Mac/Linux):\r
   - **Windows**: Press \`Windows key + R\`, type \`cmd\`, press Enter\r
   - **Mac**: Press \`Cmd + Space\`, type \`Terminal\`, press Enter\r
   - **Linux**: Press \`Ctrl + Alt + T\`\r
\r
2. **Type the command and press Enter:**\r
   \`\`\`\r
   ollama run llama3.2\r
   \`\`\`\r
\r
3. **Wait for the download** - This might take 5-30 minutes depending on your internet speed\r
\r
4. **You'll see a prompt like \`>>>\` when it's ready** - just type \`exit\` to close it\r
\r
5. Visit [ollama.com/search](https://ollama.com/search) to see what other models you can download.\r
\r
## Step 3: Allow Ollama to be accessed from the web\r
If you are running FMG locally, you don't need this step. But if you want Ollama to be available form the web-version of the FMG, you need to set OLLAMA_ORIGINS.\r
\r
### For Windows Users:\r
1. **Press \`Windows key + R\`**\r
2. **Type \`sysdm.cpl\` and press Enter**\r
3. **Click the "Environment Variables..." button**\r
4. **Click "New..." and enter:**\r
   - Variable name: \`OLLAMA_ORIGINS\`\r
   - Variable value: the FMG origins you use, for example \`https://azgaar.github.io,http://localhost:5173\`\r
5. **Click "OK" on everything**\r
6. **Restart the Ollama server if it is running. You may need to restart your computer as well**\r
\r
### For Mac Users:\r
1. **Open Terminal**\r
2. **Type this command:** \`nano ~/.zshrc\`\r
3. **Add this line at the end:**\r
   \`\`\`\r
   export OLLAMA_ORIGINS="https://azgaar.github.io,http://localhost:5173"\r
   \`\`\`\r
4. **Save and exit:**\r
   - Press \`Ctrl + X\`\r
   - Press \`Y\` to confirm\r
   - Press \`Enter\` to save\r
5. **Apply the changes:**\r
   \`\`\`\r
   source ~/.zshrc\r
   \`\`\`\r
6. **Restart your computer**\r
\r
### For Linux Users:\r
\r
1. **Open Terminal**\r
2. **Type these commands one by one:**\r
   \`\`\`\r
   echo 'export OLLAMA_HOST="0.0.0.0"' >> ~/.bashrc\r
   echo 'export OLLAMA_ORIGINS="https://azgaar.github.io,http://localhost:5173"' >> ~/.bashrc\r
   source ~/.bashrc\r
   \`\`\`\r
3. **Restart your computer**\r
\r
## Step 4: Start the server\r
\r
1. Open Command Prompt/Terminal and type \`ollama serve\`. **Leave this window open** — Ollama is now running.\r
2. Open Fantasy Map Generator and open the AI text generator with the robot button in the Notes editor. Select **ollama (local models)** from the model list.\r
3. In the key field, type the model name: \`llama3.2\` (or whatever model you downloaded). This field is a model name, not an API key.\r
4. Update the prompt, optionally adjust the temperature, and click **Generate**\r
\r
**Important:** Fantasy Map Generator connects to Ollama at \`http://localhost:11434/api/generate\`. This should work automatically by default. If you need to change the connection address, modify the endpoint in \`src/controllers/ai-generator.ts\` in a local source build.\r
\r
That's It! You can now generate text using your local AI model.\r
\r
## Using Ollama with the Assistant\r
\r
The AI text generator writes a single block of prose. Azgaar Assistant uses a local model to answer questions about the Generator and the open map, and to propose note and name changes that you apply. It talks to Ollama through the OpenAI-compatible endpoint rather than \`/api/generate\`.\r
\r
1. With \`ollama serve\` running, open Azgaar Assistant and select **Use key**.\r
2. Choose **Local** as the provider and enter the model name reported by \`ollama list\`.\r
3. Check the server address and select **Connect**. A local server needs no key.\r
\r
The server address defaults to \`http://localhost:11434/v1\`, which is Ollama's OpenAI-compatible endpoint. If Ollama runs on another machine or port, put its address in the server field and allow the Generator's origin on the Ollama side with \`OLLAMA_ORIGINS\`.\r
\r
Set the local server's context window to at least 8,192 tokens, for example by starting Ollama with \`OLLAMA_CONTEXT_LENGTH=8192 ollama serve\`; use 16,384 for long chats. The Assistant writes small scripts to read the map, which asks more of a model than plain prose does. If answers are empty or malformed, try a larger model.\r
\r
## Troubleshooting\r
\r
**If it doesn't work:**\r
- Check that \`ollama serve\` is still running in your command prompt/terminal\r
- Try typing \`ollama list\` to see if your model downloaded correctly\r
- Make sure the model name you typed in the key field matches exactly what \`ollama list\` reports\r
- If you use the hosted version of FMG, double-check \`OLLAMA_ORIGINS\` includes \`https://azgaar.github.io\`\r
\r
## Other providers\r
\r
The same dialog also supports OpenAI and Anthropic models. For those, the key field is a real API key, which is stored only in your browser's local storage and sent directly to the provider.\r
`;export{e as default};