import type { ErrorInfo, ReactNode } from "react";
import { ErrorBoundary as ReactErrorBoundary } from "react-error-boundary";
import BrandScreen from "../BrandScreen/BrandScreen";

interface Props {
  children: ReactNode;
  /*
  Quando fornecido, é chamado no lugar do reload de página inteira — em
  App.tsx isso navega pra Home via React Router, preservando o estado do
  app/SW em vez de um hard reload. O uso na raiz (main.tsx, fora do
  BrowserRouter) não passa essa prop, então mantém o reload como último
  recurso pra quando o próprio roteamento quebrou.
  */
  onReset?: () => void;
}

const ERROR_LOG_KEY = "oratio_error_log";
const MAX_LOG_ENTRIES = 20;

/*
Não existe nenhum serviço de monitoramento de erro (Sentry ou similar)
nem endpoint de log de erro do frontend no backend — sem isso, um erro
capturado aqui só ia pro console e ninguém do time ficava sabendo que
aconteceu em produção. Isso não substitui um serviço de verdade, mas pelo
menos deixa um rastro local inspecionável (via devtools ou export manual)
em vez de simplesmente sumir. Lista limitada a MAX_LOG_ENTRIES pra nunca
crescer sem limite no localStorage de quem usa o app por muito tempo.
*/
function recordError(error: Error, info: ErrorInfo) {

  try {

    const entry = {
      message: error.message,
      stack: error.stack?.split("\n").slice(0, 5).join("\n"),
      componentStack: info.componentStack?.split("\n").slice(0, 5).join("\n"),
      path: window.location.pathname,
      timestamp: new Date().toISOString(),
    };

    const raw = localStorage.getItem(ERROR_LOG_KEY);
    const log = raw ? JSON.parse(raw) : [];

    log.push(entry);

    localStorage.setItem(
      ERROR_LOG_KEY,
      JSON.stringify(log.slice(-MAX_LOG_ENTRIES))
    );

  } catch {
    // localStorage cheio/indisponível não pode derrubar o próprio handler de erro
  }

}

function Fallback({ resetErrorBoundary }: { resetErrorBoundary: () => void }) {
  return (
    <BrandScreen
      eyebrow="Algo saiu do caminho"
      title="Algo deu errado"
      actions={
        <>
          <button type="button" onClick={resetErrorBoundary}>Voltar ao início</button>
          <button type="button" onClick={() => window.location.reload()}>Recarregar</button>
        </>
      }
    >
      Encontramos um problema inesperado. Tente voltar para o início.
    </BrandScreen>
  );
}

/* Usa react-error-boundary (reset, erro dentro do fallback); o rastro local e a
   navegação de saída seguem as mesmas regras de antes. */
export default function ErrorBoundary({ children, onReset }: Props) {
  return (
    <ReactErrorBoundary
      FallbackComponent={Fallback}
      onError={(error, info) => {
        console.error("Erro inesperado capturado pelo ErrorBoundary:", error, info);
        recordError(error as Error, info);
      }}
      onReset={() => {
        if (onReset) onReset();
        else window.location.href = "/oratio/home";
      }}
    >
      {children}
    </ReactErrorBoundary>
  );
}
