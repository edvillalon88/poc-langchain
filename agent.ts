import { ChatDeepSeek } from "@langchain/deepseek";
import { createAgent, StructuredTool, SystemMessage, AIMessage } from "langchain";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { z, ZodType  } from "zod";
import * as fs from "fs";

type BusquedaArchivoInput = {
  query: string;
};

// --- DEFINICIÓN DE LA HERRAMIENTA LANGCHAIN ---
// Define el esquema de entrada usando Zod



function buscarEnArchivo(query: string): string {
    const filePath = "./datos_locales.txt";
    try {
        const fileContent = fs.readFileSync(filePath, "utf-8");
        
        // 1. Simula una búsqueda simple (solo verifica si la query está en el contenido)
        if (fileContent.toLowerCase().includes(query.toLowerCase())) {
            // Si encuentra la palabra clave, devuelve todo el contenido
            return `Resultados para "${query}": Se encontró la palabra clave. Contenido completo: \n${fileContent}`;
        } else {
            return `Resultados para "${query}": No se encontró la palabra clave en el archivo.`;
        }
    } catch (e) {
        return `Error: No se pudo leer el archivo ${filePath}.`;
    }
}

class BuscadorDatosLocales extends StructuredTool {
  name = "buscador_datos_locales";
  description = "Busca información en archivos locales";
  schema = z.object({
    query: z.string(),
  });

  async _call({ query }: { query: string }) {
    return buscarEnArchivo(query);
  }
}

// 💡 Usa la variable de entorno OPENAI_BASE_URL para el endpoint de LLM Studio
// El puerto puede variar (e.g., 1234, 5000) - ¡Verifica LLM Studio!
const LLM_STUDIO_BASE_URL = "http://localhost:1234/v1";

const llm = new ChatDeepSeek({
  apiKey: "not-needed",
  model: "qwen2.5-3b-instruct",
  temperature: 0, 
  configuration: { baseURL: LLM_STUDIO_BASE_URL }
})

// Este prompt es crucial. Le dice al modelo qué hacer y cómo usar la herramienta.
const systemPrompt = new SystemMessage({
  content: `
    Eres un asistente de IA experto en información de proyectos locales.
    Tu objetivo es responder preguntas del usuario.
    
    1. **Prioridad:** SIEMPRE que la pregunta del usuario esté relacionada con "proyecto", "nombre clave", "propósito" o "especificaciones", DEBES utilizar la herramienta 'buscador_datos_locales' primero para obtener la información relevante.
    1.2 **Obtencion de parametors para herramienta buscador_datos_locales:** En caso de ejecutar la herramienta debes inferir el valor del parametro query solo debe tener uno de los siguientes valores ("Nombre Clave del Proyecto", "Propósito Principal", "Tecnología LLM", "Framework de Agente")
    2. **Generación:** Después de ejecutar la herramienta, utiliza los resultados obtenidos para formular tu respuesta final al usuario.
    3. **Respuesta Simple:** Si la pregunta no requiere la herramienta, responde directamente.
  `,
});





const tool = new BuscadorDatosLocales()

// ⚠️ CÓDIGO CLAVE: Función principal que llama a las demás funciones
export async function runAgent(message:string) {
    const agent = await createAgent({
    
      model: llm,      // Ahora se llama 'model' en lugar de 'llm' para mayor claridad.
      tools: [tool],
      // Para LangChain 1.x, el 'prompt' que solías pasar se ha renombrado a 'systemPrompt'
      // o se pasa dentro de 'messages' o como un middleware dinámico.
      // Si 'prompt' es un string de plantilla simple, úsalo así:
      systemPrompt: systemPrompt
      
      // La verbosidad ahora se gestiona a menudo mediante LangSmith tracing.
      // Para ver el "pensamiento" en la consola sin LangSmith, usa callbacks o configura la variable de entorno DEBUG.
    });
    
    let resultTool = await agent.invoke({
        messages: message,
    });

    const lastMessage = resultTool.messages.at(-1);

    if (lastMessage instanceof AIMessage) {
      return lastMessage!.content;
    }
    
    throw "No hay respuesta del agente"
}
