"use strict";

var table = new DataTable("#vehicles", {
  responsive: true,
  autoWidth: false,
  columnDefs: [{
    orderable: false,
    targets: 0
  }],
  order: [[1, "asc"]],
  pagingType: "full_numbers",
  language: {
    lengthMenu: "Mostrar _MENU_ registros por página",
    zeroRecords: "No se encontraron resultados",
    info: "Mostrando _START_ a _END_ de _TOTAL_ registros",
    infoEmpty: "Mostrando 0 a 0 de 0 registros",
    infoFiltered: "(filtrado de _MAX_ registros en total)",
    search: "",
    searchPlaceholder: "Buscar",
    paginate: {
      first: "&laquo;",
      last: "&raquo;",
      next: "&gt;",
      previous: "&lt;"
    }
  }
});
var modalAssignDeassign = new bootstrap.Modal(document.getElementById("modalAssignDeassign"));
var rowSelected = null;

// Check disable status for buttons
var updateButtonsState = function updateButtonsState() {
  var seleccionados = $('#vehicles tbody input[type="checkbox"]:checked').length;
  $("#assignDeassignBtn").prop("disabled", seleccionados !== 1);
  $("#sendParameterBtn").prop("disabled", seleccionados !== 1);
  $("#removeParameterBtn").prop("disabled", seleccionados !== 1);
};
updateButtonsState();

// Only one row can be selected per time
$("#vehicles tbody").on("change", 'input[type="checkbox"]', function (e) {
  var checkbox = e.target;
  if (checkbox.checked) {
    $('#vehicles tbody input[type="checkbox"]').not(checkbox).prop("checked", false);
    $("#vehicles tbody tr td").removeClass("highlight");
    $(checkbox).closest("tr").find("td").addClass("highlight");
  } else {
    $(checkbox).closest("tr").find("td").removeClass("highlight");
  }
  updateButtonsState();
});

// Botón Editar
$("#editBtn").on("click", function () {
  var seleccionados = $('#vehicles tbody input[type="checkbox"]:checked');
  if (seleccionados.length !== 1) {
    Swal.fire({
      icon: "warning",
      title: "Registro no seleccionado",
      text: "Por favor, selecciona un registro para editar.",
      buttonsStyling: false,
      customClass: {
        confirmButton: "btn btn-dark rounded-0 ms-3",
        cancelButton: "btn btn-outline-dark rounded-0"
      }
    });
    return;
  }
  rowSelected = seleccionados.closest("tr");
  var data = table.row(rowSelected).data();
  $("#usernameEdit").val(data[1]);
  $("#vehiclesurnameEdit").val(data[2]);
  $("#emailEdit").val(data[3]);
  $("#nfcKeyEdit").val(data[4]);
  modalEdit.show();
});

// Add user to selected users box
var usersAssigned = [];
$("#assignUser").click(function (e) {
  e.preventDefault();
  var user = $("#userAssigned").val();
  if (user === "") {
    Swal.fire({
      icon: "warning",
      title: "Usuario no seleccionado",
      text: "Por favor, selecciona un usuario.",
      buttonsStyling: false,
      customClass: {
        confirmButton: "btn btn-dark rounded-0 ms-3",
        cancelButton: "btn btn-outline-dark rounded-0"
      }
    });
    return;
  } else {
    // Check if user is already assigned
    if (usersAssigned.indexOf(user) !== -1) {
      Swal.fire({
        icon: "warning",
        title: "Usuario ya asignado",
        text: "Por favor, selecciona otro usuario.",
        buttonsStyling: false,
        customClass: {
          confirmButton: "btn btn-dark rounded-0 ms-3",
          cancelButton: "btn btn-outline-dark rounded-0"
        }
      }).then(function () {
        $("#userAssigned").val("");
      });
    } else {
      usersAssigned.push(user);
      var userPills = "<span class=\"badge text-bg-dark rounded-0 me-2 mb-2 p-2 fw-light fs-6\"><span>".concat(user, "</span><a href=\"#\" class=\"ms-2 text-white text-decoration-none\" onclick=\"removeUser(this)\"\n                      >&#10005;</a\n                    ></span>");
      $("#usersSelectedBox").append(userPills);
      $("#userAssigned").val("");
    }
  }
});

// Save users
$("#updateAssignDeassign").on("click", function () {
  Swal.fire({
    icon: "success",
    title: "Usuarios asignados",
    text: "Las asignaciones se han realizado exitosamente.",
    buttonsStyling: false,
    customClass: {
      confirmButton: "btn btn-dark rounded-0 ms-3",
      cancelButton: "btn btn-outline-dark rounded-0"
    }
  });
  modalAssignDeassign.hide();
});

// Send XML parameters
$("#sendParameterBtn").on("click", function () {
  Swal.fire({
    title: "Enviar parámetro",
    text: "¿Está seguro de que desea enviar el parámetro XML al servidor?",
    iconHtml: '<img src="../images/question-prompt.svg" width="80" height="80">',
    reverseButtons: true,
    showCancelButton: true,
    confirmButtonText: "Sí, Enviar",
    cancelButtonText: "No, Cancelar",
    buttonsStyling: false,
    customClass: {
      icon: "border-0",
      confirmButton: "btn btn-dark rounded-0 ms-3",
      cancelButton: "btn btn-outline-dark rounded-0"
    }
  }).then(function (result) {
    if (result.isConfirmed) {
      Swal.fire({
        title: "Parámetro enviado",
        text: "Los datos han sido enviados correctamente.",
        icon: "success",
        buttonsStyling: false,
        customClass: {
          confirmButton: "btn btn-dark rounded-0"
        }
      });
    }
  });
});

// Remove XML parameters
$("#removeParameterBtn").on("click", function () {
  Swal.fire({
    title: "Quitar parámetro",
    text: "¿Está seguro de que desea quitar el parámetro XML del servidor?",
    iconHtml: '<img src="../images/question-prompt.svg" width="80" height="80">',
    reverseButtons: true,
    showCancelButton: true,
    confirmButtonText: "Sí, Quitar",
    cancelButtonText: "No, Cancelar",
    buttonsStyling: false,
    customClass: {
      icon: "border-0",
      confirmButton: "btn btn-dark rounded-0 ms-3",
      cancelButton: "btn btn-outline-dark rounded-0"
    }
  }).then(function (result) {
    if (result.isConfirmed) {
      Swal.fire({
        title: "Parámetro quitado",
        text: "Los datos han sido quitados correctamente.",
        icon: "success",
        buttonsStyling: false,
        customClass: {
          confirmButton: "btn btn-dark rounded-0"
        }
      });
    }
  });
});

// OTHER FUNCTIONS
var removeUser = function removeUser(el) {
  var user = $(el).parent().find("span").text();

  // Delete user from array
  var userToRemove = usersAssigned.indexOf(user);
  if (userToRemove !== -1) {
    Swal.fire({
      title: "Deasignar usuario",
      text: "¿Está seguro que desea deasignar este usuario?",
      iconHtml: '<img src="../images/question-prompt.svg" width="80" height="80">',
      reverseButtons: true,
      showCancelButton: true,
      confirmButtonText: "Sí, Deasignar",
      cancelButtonText: "No, Cancelar",
      buttonsStyling: false,
      customClass: {
        icon: "border-0",
        confirmButton: "btn btn-dark rounded-0 ms-3",
        cancelButton: "btn btn-outline-dark rounded-0"
      }
    }).then(function (result) {
      if (result.isConfirmed) {
        usersAssigned.splice(userToRemove, 1);
        $(el).parent().remove();
        Swal.fire({
          title: "Deasignación realizada",
          text: "El usuario ha sido deasignado.",
          icon: "success",
          buttonsStyling: false,
          customClass: {
            confirmButton: "btn btn-dark rounded-0"
          }
        });
      }
    });
  }
};
//# sourceMappingURL=vehicles-management.js.map