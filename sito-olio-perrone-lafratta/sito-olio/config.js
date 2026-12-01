// Configurazione del sito: è l'unico file da compilare.
// I dati di Firebase si trovano in: Impostazioni progetto → Le tue app → Configurazione SDK.
window.OLIO_CONFIG = {
  firebase: {
    apiKey: "AIzaSyAFlPEQCpDZSzu0RaSIHa0Twnz3-hGU1Ik",
    authDomain: "olio-883dc.firebaseapp.com",
    databaseURL: "https://olio-883dc-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "olio-883dc",
    appId: "1:966720439907:web:ad669768b9dc0c83e65a56"
  },
  // Spese di spedizione: null = "da concordare"; un numero (es. 5) = importo in euro, aggiunto al totale.
  spedizione: null,
  // Link di pagamento sicuro (https://...). Vuoto = nessun pulsante di pagamento dopo l'ordine.
  pagamentoUrl: "",
  // Testo mostrato al cliente dopo la registrazione dell'ordine: modificalo come preferisci.
  messaggioOrdine: "Ti contatteremo ai recapiti indicati per concordare pagamento e consegna."
};
