import axios, { AxiosError } from "axios";
import type { InternalAxiosRequestConfig } from "axios";
import { RELEASE_SEEN_KEY } from "../utils/releaseNotice";

/*
================================
AXIOS INSTANCE
================================
*/

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    "x-app": "oratio"
  }
});

/*
================================
CONTROLE DE REFRESH (ANTI-BUG)
================================
*/

let isRefreshing = false;
let failedQueue: {
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}[] = [];

function processQueue(error: unknown, token: string | null = null) {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token as string);
    }
  });

  failedQueue = [];
}

/*
================================
ROTAS PÚBLICAS DE AUTH
================================
Um 401 nessas rotas é uma resposta de negócio normal (senha errada,
token inválido/expirado, etc.), não uma sessão vencida. Elas nunca
devem disparar o fluxo de refresh automático — isso fazia o login com
senha errada, por exemplo, tentar renovar um token que não tem nada a
ver, falhar, e cair num logout() que recarrega a página inteira antes
da mensagem de erro real (ex: "Invalid credentials") sequer aparecer
na tela.
*/

const PUBLIC_AUTH_PATHS = [
  "/auth/login",
  "/auth/google",
  "/auth/refresh",
  "/auth/logout",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/resend-verification",
  "/auth/verify-email",
  "/auth/verify-email-change",
  "/auth/check-verification",
];

function isPublicAuthRequest(url?: string) {
  if (!url) return false;
  return PUBLIC_AUTH_PATHS.some((p) => url.includes(p));
}

/*
================================
LOGOUT (limpa toda a sessão)
================================
Remove tudo do localStorage, exceto chaves globais
que não são dados de usuário (versão do app, throttle
de ping) — assim qualquer cache novo adicionado no
futuro (perfil, consagração, liturgia etc.) já fica
coberto automaticamente, sem precisar lembrar de somar
mais um removeItem aqui.
*/

const KEEP_ON_LOGOUT = new Set([
  "app_version",
  "last_ping",
  // Preferência de aparelho (tamanho de fonte, tema de leitura da Bíblia),
  // não é dado de conta — não faz sentido resetar no logout.
  "bibliaLeituraPrefs",
  // Modo de leitura da Bíblia (português / latim / fiel ao latim): preferência de aparelho.
  "bibliaLatimModo",
  // "Já vi" do aviso de novidade (novo design): por aparelho; se o logout apagasse, o aviso voltaria.
  RELEASE_SEEN_KEY,
  // Barra de conversas do Vox no PC (recolhida/largura): preferência de aparelho (utils/voxSidebar.ts).
  "vox_sidebar",
]);

export function clearSession(redirectTo: string = "/login") {
  // o "voltar ao Vox" é da sessão da aba: não pode sobreviver ao logout
  try { sessionStorage.removeItem("oratio_vox_return"); } catch { /* sem sessionStorage */ }
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);
    if (key && !KEEP_ON_LOGOUT.has(key)) {
      localStorage.removeItem(key);
    }
  }
  window.location.href = redirectTo;
}

/*
================================
PERSIST / DESCARTE DE SESSÃO
================================
Grava o par de tokens e seta o header default. Contrapartida do clearSession,
mas sem redirect — quem chama decide pra onde ir.
*/
export function persistSession(accessToken: string, refreshToken: string) {
  localStorage.setItem("access_token", accessToken);
  localStorage.setItem("refresh_token", refreshToken);
  api.defaults.headers.Authorization = `Bearer ${accessToken}`;
}

/*
Descarta um header default que possa ter sobrado, SEM tocar no localStorage e
SEM redirect. Usado quando um login foi feito no backend (tokens emitidos) mas
o frontend decide NÃO adotar a sessão — o caso do cadastro repetido pela tela
/register (ver Register.tsx / spec login-google §"Fase E → E3").
*/
export function clearAuthHeader() {
  delete api.defaults.headers.Authorization;
}

/*
 Sessão que existia e deixou de valer (refresh recusado): vai ao login COM um
 aviso (`?expirou=1`), em vez de largar a pessoa na tela de entrada sem
 explicação. O logout voluntário continua indo a /login puro (clearSession).
*/
function logout() {
  clearSession("/login?expirou=1");
}

/*
================================
REQUEST INTERCEPTOR
================================
*/

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {

  const token = localStorage.getItem("access_token");

  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

/*
================================
RESPONSE INTERCEPTOR
================================
*/

api.interceptors.response.use(

  (response) => response,

  async (error: AxiosError) => {

    /*
     `_retry` é nosso, não do axios: marca a requisição que já passou por um
     refresh, pra um 401 na retentativa não disparar outro refresh em loop.
    */
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    /*
    Se não tem config, só retorna erro
    */
    if (!originalRequest) {
      return Promise.reject(error);
    }

    /*
    Se deu 401 e não tentou refresh ainda
    */
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !isPublicAuthRequest(originalRequest.url)
    ) {

      /*
      🔥 Se já está fazendo refresh → fila
      */
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (token: string) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              resolve(api(originalRequest));
            },
            reject: (err: unknown) => reject(err),
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {

        const refreshToken = localStorage.getItem("refresh_token");

        if (!refreshToken) {
          /*
          Sem refresh_token E sem access_token = nunca houve sessão
          (visitante sem conta esbarrando numa rota protegida, ex: tentar
          concluir uma oração). Não é sessão expirada — não desloga nem
          redireciona, só deixa o 401 seguir pro catch de quem chamou.
          */
          const hadSession = !!localStorage.getItem("access_token");
          if (hadSession) {
            logout();
          }
          return Promise.reject(error);
        }

        /*
        🔥 REFRESH TOKEN
        */
        const response = await axios.post(
          `${import.meta.env.VITE_API_URL}/auth/refresh`,
          {
            refresh_token: refreshToken
          },
          {
            headers: {
              "x-app": "oratio"
            }
          }
        );

        const newAccessToken = response.data.access_token;
        const newRefreshToken = response.data.refresh_token;

        /*
        🔥 salva novos tokens
        */
        localStorage.setItem("access_token", newAccessToken);
        localStorage.setItem("refresh_token", newRefreshToken);

        /*
        🔥 libera fila
        */
        processQueue(null, newAccessToken);

        /*
        🔥 refaz request original
        */
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

        return api(originalRequest);

      } catch (err) {

        /*
        O refresh falhou. Só é "sessão expirada" quando o SERVIDOR recusou o
        token (401/403). Rede caída, timeout, servidor dormindo/reiniciando
        (Render free + deploys: 502/503/504) NÃO é sessão inválida: deslogar
        aí jogava a pessoa pro login "sessão expirou" à toa, com o refresh
        token ainda válido. Nesses casos mantém os tokens e só rejeita — a
        próxima requisição tenta o refresh de novo.
        */
        processQueue(err, null);
        const status = (err as AxiosError)?.response?.status;
        if (status === 401 || status === 403) {
          logout();
        }

        return Promise.reject(err);

      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;