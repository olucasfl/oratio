import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";

import { readFlash } from "../../utils/flash";

/*
Mostra a mensagem "flash" (utils/flash.ts) da navegação atual como toast
(sonner, tema do canvas em AppToaster). Montado no App fora das Routes —
sobrevive ao navigate() que dispara o flash. Hoje só o E4 do login com Google
usa isto ("Sua conta Google foi conectada"). Não renderiza nada por si.
*/
export default function FlashToast() {
  const location = useLocation();

  // a cada troca de rota, consome uma mensagem pendente (se houver)
  useEffect(() => {
    const pending = readFlash();
    if (pending) toast.success(pending);
  }, [location.pathname]);

  return null;
}
