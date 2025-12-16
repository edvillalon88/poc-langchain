import { runAgent } from "./agent"
const args = process.argv.slice(2);
const input = args.join(" ");
runAgent(input)
    .then((respuesta) =>{
      console.log("-> Respuesta:");
      console.log(respuesta);
      console.log("#####");
    })
    .catch((error) => console.error("-> Error fatal en la ejecución:", error));



