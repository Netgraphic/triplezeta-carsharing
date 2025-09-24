const validateEmail = (email) => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
};

const logout = (e) => {
  e.preventDefault();
  localStorage.removeItem("geotabAPI_credentials");
  localStorage.removeItem("geotabAPI_server");

  window.location.href = "./login.html";
};

const showNFCField = (check, nfcField) => {
  const isDriver = check === "true";

  if (isDriver) $(nfcField).removeClass("d-none");
  else $(nfcField).addClass("d-none");
};

const swalAlert = (icon, title, text) => {
  Swal.fire({
    icon,
    title,
    text,
    buttonsStyling: false,
    customClass: {
      confirmButton: "btn btn-dark rounded-0 ms-3",
      cancelButton: "btn btn-outline-dark rounded-0",
    },
  });
};
