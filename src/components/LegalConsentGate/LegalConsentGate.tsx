import { useState } from "react"
import { createPortal } from "react-dom"
import { ChevronLeft } from "lucide-react"

import Logo from "../Logo/Logo"
import OIcon from "../OIcon/OIcon"
import TermsOfUseContent from "../TermsOfUseContent/TermsOfUseContent"
import PrivacyPolicyContent from "../PrivacyPolicyContent/PrivacyPolicyContent"
import DeleteAccountModal from "../DeleteAccountModal/DeleteAccountModal"
import GoogleSignInButton from "../GoogleSignInButton/GoogleSignInButton"
import { acceptLegalTerms } from "../../services/profileService"
import { logout } from "../../services/authService"
import { getAuthErrorMessage } from "../../utils/authErrors"

import styles from "./LegalConsentGate.module.css"

type View = "consent" | "terms" | "privacy"

interface Props {
  mode: "pre-account" | "post-account"
  onAccept: () => void
  onDecline: () => void
  /* Só usados em mode="post-account" (repassados ao DeleteAccountModal). */
  userEmail?: string
  hasPassword?: boolean
  hasGoogle?: boolean
  /*
   Só em mode="pre-account", no cadastro pelo Google. O popup do Google só
   abre com um clique real no botão oficial do GIS — código nosso não
   consegue abri-lo depois de um "Aceitar" comum. Por isso, quando esta prop
   vem, o próprio botão de aceitar É o "Continuar com Google": marcar as duas
   caixas e clicar nele aceita e abre o popup no mesmo gesto. Recebe o
   id_token do Google.
  */
  googleAccept?: (credential: string) => void
}

/*
 Componente único reusado nas quatro portas do consentimento (spec
 `docs/specs/consentimento-privacidade.md`), em dois modos:

 - "pre-account" (portas 1 e 2, dentro de Register.tsx, sem sessão): aceitar
   chama só onAccept() — quem chama decide o que fazer (register() ou abrir
   o popup do Google). Recusar só chama onDecline() (fecha o overlay) —
   nenhuma saída oferecida, porque nada foi criado ainda.
 - "post-account" (porta 4, e a chamada que a porta 2 faz depois do popup):
   aceitar chama POST /users/me/legal-terms-accepted e SÓ ENTÃO onAccept().
   Recusar NÃO fecha — troca o conteúdo pelas duas saídas ("Sair do app" /
   "Excluir minha conta"); onDecline() nunca é chamado neste modo.

 As duas caixas nascem desmarcadas e são AMBAS obrigatórias — "Aceitar e
 continuar" fica desabilitado até as duas estarem marcadas (nunca vêm
 pré-marcadas, ao contrário do modelo do Google). Ler um documento troca
 a VIEW interna (nunca uma navegação de rota) — as caixas nunca desmontam,
 então o estado marcado sobrevive ao "Voltar" sem esforço nenhum.
*/
export default function LegalConsentGate({
  mode,
  onAccept,
  onDecline,
  userEmail = "",
  hasPassword = false,
  hasGoogle = false,
  googleAccept,
}: Props){

  const [view, setView] = useState<View>("consent")
  const [termsChecked, setTermsChecked] = useState(false)
  const [privacyChecked, setPrivacyChecked] = useState(false)
  const [declined, setDeclined] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const bothChecked = termsChecked && privacyChecked

  async function handleAccept(){

    if(mode === "pre-account"){
      onAccept()
      return
    }

    setError(null)
    setLoading(true)

    try{
      await acceptLegalTerms()
      onAccept()
    }catch(err){
      setError(getAuthErrorMessage(err, "Não foi possível registrar seu aceite. Tente novamente."))
      setLoading(false)
    }

  }

  function handleDecline(){

    if(mode === "pre-account"){
      onDecline()
      return
    }

    // post-account: NUNCA chama onDecline — só revela as duas saídas.
    // Recusar não é um pedido de exclusão nem de logout, só o caminho.
    setDeclined(true)

  }

  function handleSairDoApp(){
    logout()
  }

  if(view === "terms" || view === "privacy"){
    return createPortal(
      <div className={styles.overlay}>
        <div className={styles.card}>

          <div className={styles.readerHeader}>
            <button
              type="button"
              className={styles.backButton}
              onClick={()=>setView("consent")}
            >
              <ChevronLeft size={18} />
              Voltar
            </button>
          </div>

          <div className={styles.scroll}>
            {view === "terms" ? <TermsOfUseContent/> : <PrivacyPolicyContent/>}
          </div>

        </div>
      </div>,
      document.body,
    )
  }

  return createPortal(

    <div className={styles.overlay}>

      <div className={styles.brand}>
        <Logo size={52} animated />
        <span className={`o-cz o-gt ${styles.brandWord}`}>ORATIO</span>
      </div>

      <div className={styles.card}>

        {declined ? (

          <div className={styles.declined}>

            <h2>Sem aceitar, não é possível continuar</h2>

            <p className={styles.hint}>
              Você pode sair sem perder nada, ou excluir sua conta e todos os seus dados.
            </p>

            <div className={styles.declinedActions}>
              <button
                type="button"
                className={styles.buttonSecondary}
                onClick={handleSairDoApp}
              >
                Sair do app
              </button>

              <button
                type="button"
                className={styles.buttonDanger}
                onClick={()=>setDeleteOpen(true)}
              >
                Excluir minha conta
              </button>
            </div>

          </div>

        ) : (

          <>

            <p className={`o-eb ${styles.eyebrow}`}>Antes de começar</p>

            <h2>Sua privacidade em primeiro lugar</h2>

            <p className={styles.hint}>
              Suas intenções e sua caminhada de fé são dados pessoais sensíveis. Leia os documentos e marque os dois campos para continuar.
            </p>

            <div className={styles.docs}>
              <button type="button" className={styles.doc} onClick={()=>setView("terms")}>
                <span className={styles.docIcon}><OIcon name="confissao" size={26} /></span>
                <span className={styles.docText}><strong>Termos de Uso</strong><small>Como o Oratio funciona</small></span>
                <OIcon name="ch" size={18} />
              </button>
              <button type="button" className={styles.doc} onClick={()=>setView("privacy")}>
                <span className={styles.docIcon}><OIcon name="lock" size={26} /></span>
                <span className={styles.docText}><strong>Política de Privacidade</strong><small>Como cuidamos dos seus dados</small></span>
                <OIcon name="ch" size={18} />
              </button>
            </div>

            {error && <p className={styles.errorText}>{error}</p>}

            <div className={styles.checkboxRow}>
              <input
                id="legal-consent-terms"
                type="checkbox"
                checked={termsChecked}
                onChange={(e)=>setTermsChecked(e.target.checked)}
                disabled={loading}
              />
              <label htmlFor="legal-consent-terms">
                Aceito os{" "}
                <button
                  type="button"
                  className={styles.linkButton}
                  onClick={(e)=>{ e.stopPropagation(); setView("terms") }}
                >
                  Termos de Uso
                </button>
              </label>
            </div>

            <div className={styles.checkboxRow}>
              <input
                id="legal-consent-privacy"
                type="checkbox"
                checked={privacyChecked}
                onChange={(e)=>setPrivacyChecked(e.target.checked)}
                disabled={loading}
              />
              <label htmlFor="legal-consent-privacy">
                Aceito o tratamento dos meus dados conforme a{" "}
                <button
                  type="button"
                  className={styles.linkButton}
                  onClick={(e)=>{ e.stopPropagation(); setView("privacy") }}
                >
                  Política de Privacidade
                </button>
              </label>
            </div>

            <div
              className={
                mode === "pre-account" && googleAccept
                  // botão do GIS tem largura mínima de 240px: empilha (Google
                  // em cima, largura total) em vez de espremer ao lado do Recusar
                  ? `${styles.actions} ${styles.actionsGoogle}`
                  : styles.actions
              }
            >
              <button
                type="button"
                className={styles.buttonSecondary}
                onClick={handleDecline}
                disabled={loading}
              >
                Recusar
              </button>

              {mode === "pre-account" && googleAccept ? (
                bothChecked ? (
                  <GoogleSignInButton onCredential={googleAccept} />
                ) : (
                  <button
                    type="button"
                    className={styles.buttonPrimary}
                    disabled
                  >
                    Continuar com Google
                  </button>
                )
              ) : (
                <button
                  type="button"
                  className={styles.buttonPrimary}
                  onClick={handleAccept}
                  disabled={!bothChecked || loading}
                >
                  {loading ? "Aceitando..." : "Aceitar e continuar"}
                </button>
              )}
            </div>

          </>

        )}

      </div>

      {mode === "post-account" && (
        <DeleteAccountModal
          open={deleteOpen}
          userEmail={userEmail}
          hasPassword={hasPassword}
          hasGoogle={hasGoogle}
          onClose={()=>setDeleteOpen(false)}
        />
      )}

    </div>,

    document.body,

  )

}
