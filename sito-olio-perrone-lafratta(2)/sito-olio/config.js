// Configurazione del sito: è l'unico file da compilare.
// I dati di Firebase si trovano in: Impostazioni progetto → Le tue app → Configurazione SDK.
window.OLIO_CONFIG = {
  firebase: {
    apiKey: "INSERISCI_API_KEY",
    authDomain: "INSERISCI.firebaseapp.com",
    databaseURL: "https://INSERISCI-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "INSERISCI",
    appId: "INSERISCI_APP_ID"
  },
  // Spese di spedizione: null = "da concordare"; un numero (es. 5) = importo in euro, aggiunto al totale.
  spedizione: null,
  // Link di pagamento sicuro (https://...). Vuoto = nessun pulsante di pagamento dopo l'ordine.
  pagamentoUrl: "",
  // Testo mostrato al cliente dopo la registrazione dell'ordine: modificalo come preferisci.
  messaggioOrdine: "Ti contatteremo ai recapiti indicati per concordare pagamento e consegna."
};
