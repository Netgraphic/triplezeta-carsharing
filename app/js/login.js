$("#formLogin").on("submit", async (e) => {
  e.preventDefault();

  // userName: sergio.riquelme@triplezeta.io
  // password: Inicio.20250812

  const fields = [
    { sel: "#emailLogin", value: $("#emailLogin").val().trim() },
    { sel: "#passwordLogin", value: $("#passwordLogin").val().trim() },
  ];

  const authentication = {
    credentials: {
      database: "metislab",
      userName: fields[0].value,
      password: fields[1].value,
    },
  };

  let formValid = true;

  // 1) Check every field and apply classes based on the content
  fields.forEach((c) => {
    const $el = $(c.sel);

    // If it has text, remove the border-danger class and add borde-dark
    if (c.value) {
      $el.removeClass("border-bottom border-2 border-danger");
    } else {
      // If it is empty, remove any border-dark class and ignore de validation
      $el
        .removeClass("border-bottom border-dark")
        .addClass("border-bottom border-2 border-danger");
      formValid = false;
    }
  });

  if (!formValid) {
    Swal.fire({
      icon: "warning",
      title: "Campos obligatorios",
      text: "Por favor, completa los campos resaltados en rojo.",
      buttonsStyling: false,
      customClass: {
        confirmButton: "btn btn-dark rounded-0 ms-3",
        cancelButton: "btn btn-outline-dark rounded-0",
      },
    });

    return;
  }

  // 2) Validate email
  const $email = $("#emailLogin");
  const emailVal = fields[0].value;
  if (!validateEmail(emailVal)) {
    $email
      .removeClass("border-bottom border-dark")
      .addClass("border-bottom border-2 border-danger");
    Swal.fire({
      icon: "warning",
      title: "Email inválido",
      text: "Por favor, ingresa un email con formato correcto.",
      buttonsStyling: false,
      customClass: {
        confirmButton: "btn btn-dark rounded-0 ms-3",
        cancelButton: "btn btn-outline-dark rounded-0",
      },
    });

    return;
  } else {
    // Email correct: remove danger class
    $email.removeClass("border-bottom border-2 border-danger");
  }

  const api = new GeotabApi(authentication);

  await api
    .authenticate()
    .then((response) => {
      let timerInterval;
      Swal.fire({
        title: "Autenticación exitosa",
        html: "Iniciando sesión...",
        timer: 2000,
        timerProgressBar: true,
        didOpen: () => {
          Swal.showLoading();
        },
        willClose: () => {
          clearInterval(timerInterval);
        },
      }).then((result) => {
        if (result.dismiss === Swal.DismissReason.timer) {
          window.location.href = "./";
        }
      });
    })
    .catch((error) => {
      Swal.fire({
        title: "Error al iniciar sesión",
        text: "Por favor, asegúrate de ingresar las credenciales correctas.",
        icon: "error",
        buttonsStyling: false,
        customClass: {
          confirmButton: "btn btn-dark rounded-0",
        },
      });
      console.log(error);
    });
});
