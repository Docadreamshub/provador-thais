import React, { useState, useEffect } from 'react';
import { Upload, Camera, Sparkles, RefreshCw, Download, Shirt, User, Info, CheckCircle2, AlertCircle, X } from 'lucide-react';

/**
 * THAIS GUSMÃO - PROVADOR VIRTUAL IA
 * * * INSTRUÇÕES PARA CONFIGURAÇÃO NO STACKBLITZ:
 * 1. Ao criar um novo projeto "React" ou "Vite", procure na lateral esquerda a pasta 'src'.
 * 2. Dentro de 'src', você verá um arquivo chamado 'App.tsx' ou 'App.jsx'.
 * 3. Clique nele, apague TODO o conteúdo e cole este código completo aqui do Canvas.
 * 4. IMPORTANTE: Se o arquivo original se chamava 'App.tsx', renomeie-o para 'App.jsx' 
 * (clique com o botão direito no nome do arquivo -> Rename).
 * 5. Agora clique em "Create Repository" para salvar no GitHub.
 */

const apiKey = "AIzaSyAkpURWPCfchIw1oVK9Ehn5x072FVpQ4Ew"; 

const App = () => {
  const [modelImage, setModelImage] = useState(null);
  const [garmentImage, setGarmentImage] = useState(null);
  const [description, setDescription] = useState("");
  const [resultImage, setResultImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });

  // Captura automática da imagem do produto enviada pela Tray via URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const imgUrl = urlParams.get('img');
    if (imgUrl) {
      setGarmentImage({ url: decodeURIComponent(imgUrl), isExternal: true });
    }
  }, []);

  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = (error) => reject(error);
    });
  };

  const urlToBase64 = async (url) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (err) {
      console.error("Erro ao processar imagem do produto:", err);
      return null;
    }
  };

  const handleFileUpload = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      const url = URL.createObjectURL(file);
      if (type === 'model') setModelImage({ file, url });
      else setGarmentImage({ file, url, isExternal: false });
    }
  };

  const tryOnClothes = async () => {
    if (!modelImage || !garmentImage) {
      setStatus({ type: 'error', message: 'Por favor, envie a sua foto primeiro.' });
      return;
    }

    if (!apiKey) {
      setStatus({ type: 'error', message: 'Erro: API Key não configurada.' });
      return;
    }

    setLoading(true);
    setStatus({ type: 'info', message: 'A IA está a ajustar o look ao seu corpo...' });

    try {
      const modelBase64 = await fileToBase64(modelImage.file);
      let garmentBase64;
      
      if (garmentImage.isExternal) {
        garmentBase64 = await urlToBase64(garmentImage.url);
      } else {
        garmentBase64 = await fileToBase64(garmentImage.file);
      }
      
      if (!garmentBase64) throw new Error("Erro na imagem do produto.");

      const prompt = `FOTORREALISMO EXTREMO. Marca Thais Gusmão. Veste a roupa da imagem do produto na pessoa da imagem da modelo. Mantém a identidade da pessoa, luz natural de estúdio, alta costura.`;

      const payload = {
        contents: [{
          parts: [
            { text: prompt },
            { inlineData: { mimeType: "image/png", data: modelBase64 } },
            { inlineData: { mimeType: "image/png", data: garmentBase64 } }
          ]
        }],
        generationConfig: { 
            responseModalities: ['TEXT', 'IMAGE'],
            temperature: 0.4
        }
      };

      const fetchWithRetry = async (url, options, retries = 5, backoff = 1000) => {
        try {
          const res = await fetch(url, options);
          if (!res.ok) throw new Error();
          return res;
        } catch (err) {
          if (retries <= 0) throw err;
          await new Promise(r => setTimeout(r, backoff));
          return fetchWithRetry(url, options, retries - 1, backoff * 2);
        }
      };

      const response = await fetchWithRetry(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();
      const base64Image = result.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;

      if (base64Image) {
        setResultImage(`data:image/png;base64,${base64Image}`);
        setStatus({ type: 'success', message: 'Look gerado com sucesso!' });
      } else {
        throw new Error("Falha ao gerar.");
      }
    } catch (error) {
      setStatus({ type: 'error', message: 'Erro na conexão com a IA. Tente novamente em instantes.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-black font-sans p-4">
      <div className="max-w-5xl mx-auto">
        <header className="text-center mb-8">
            <h1 className="text-2xl font-bold uppercase tracking-tighter">Provador Virtual</h1>
            <p className="text-gray-500 text-xs">Exclusivo Thais Gusmão</p>
        </header>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="border border-gray-100 p-5 rounded-xl bg-gray-50">
              <h3 className="text-sm font-bold uppercase mb-4 flex items-center gap-2"><User size={16}/> 1. Envie a sua foto</h3>
              <div className="relative h-40 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center bg-white overflow-hidden hover:border-black transition-all">
                <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={(e) => handleFileUpload(e, 'model')} accept="image/*" />
                {modelImage ? (
                    <img src={modelImage.url} className="h-full w-full object-cover" alt="Sua foto" />
                ) : (
                    <div className="text-center p-4">
                        <Camera className="mx-auto text-gray-300 mb-2" />
                        <p className="text-xs text-gray-400">Clique para selecionar foto do seu dispositivo</p>
                    </div>
                )}
              </div>
            </div>

            <div className="border border-gray-100 p-5 rounded-xl bg-gray-50">
              <h3 className="text-sm font-bold uppercase mb-4 flex items-center gap-2"><Shirt size={16}/> 2. Peça Selecionada</h3>
              <div className="h-32 border border-gray-200 rounded-lg flex items-center justify-center bg-white overflow-hidden">
                {garmentImage ? (
                    <img src={garmentImage.url} className="h-full object-contain" alt="Roupa" />
                ) : (
                    <p className="text-xs text-gray-400 italic">Carregando imagem do site...</p>
                )}
              </div>
            </div>

            <button 
              onClick={tryOnClothes}
              disabled={loading}
              className="w-full bg-black text-white py-4 font-bold uppercase text-xs tracking-widest hover:opacity-80 transition-all disabled:bg-gray-300 flex items-center justify-center gap-3"
            >
              {loading ? <RefreshCw className="animate-spin" size={18} /> : <Sparkles size={18} />}
              {loading ? "A processar..." : "Ver o look em mim"}
            </button>

            {status.message && (
              <div className={`p-3 text-xs text-center rounded ${status.type === 'error' ? 'bg-red-50 text-red-600' : 'bg-black text-white'}`}>
                {status.message}
              </div>
            )}
          </div>

          <div className="bg-gray-50 rounded-2xl border border-gray-100 flex items-center justify-center min-h-[400px] relative">
            {resultImage ? (
              <div className="p-4 flex flex-col items-center gap-4">
                 <img src={resultImage} className="max-h-[550px] rounded-lg shadow-xl" alt="Resultado" />
                 <button onClick={() => window.print()} className="text-[10px] font-bold uppercase border-b border-black">Guardar esta pré-visualização</button>
              </div>
            ) : (
              <div className="text-center opacity-20">
                <Sparkles size={48} className="mx-auto mb-2" />
                <p className="text-xs font-bold uppercase tracking-widest">A aguardar criação</p>
              </div>
            )}
            
            {loading && (
                <div className="absolute inset-0 bg-white/80 flex flex-col items-center justify-center backdrop-blur-sm">
                    <div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin mb-4"></div>
                    <p className="text-[10px] font-bold uppercase tracking-widest animate-pulse">A IA Thais Gusmão está a trabalhar...</p>
                </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;