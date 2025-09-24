// Validates user's session
(async () => {
  try {
    const credentials = JSON.parse(
      localStorage.getItem("geotabAPI_credentials")
    );

    if (!credentials || !credentials.sessionId) {
      throw new Error("No credentials stored");
    }

    const authentication = {
      credentials: {
        database: credentials.database,
        userName: credentials.userName,
        sessionId: credentials.sessionId,
      },
      path: "my.geotab.com",
    };

    const api = new GeotabApi(authentication);

    await api.getSession();
  } catch (error) {
    console.log("Error obteniendo sesión:", error);

    // Avoid infinite redirection loops
    if (!window.location.href.includes("login.html")) {
      window.location.href = "./login.html";
    }
  }
})();

// Loader when loading the page
setTimeout(() => {
  window.FakeLoader.init();
}, 200);
