"use strict";

var _utilsMin = require("./dist/utils.min.js");
var table = new DataTable("#users", {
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
var modalAdd = new bootstrap.Modal(document.getElementById("modalAdd"));
var modalEdit = new bootstrap.Modal(document.getElementById("modalEdit"));
var modalAssignDeassign = new bootstrap.Modal(document.getElementById("modalAssignDeassign"));
var rowSelected = null;

// Check disable status for buttons. Buttons are enabled only when a record is selected.
var updateButtonsState = function updateButtonsState() {
  var seleccionados = $('#users tbody input[type="checkbox"]:checked').length;
  $("#editBtn").prop("disabled", seleccionados !== 1);
  $("#deleteBtn").prop("disabled", seleccionados !== 1);
  $("#assignDeassignBtn").prop("disabled", seleccionados !== 1);
};
updateButtonsState();

// Only one row can be selected per time
$("#users tbody").on("change", 'input[type="checkbox"]', function (e) {
  var checkbox = e.target;
  if (checkbox.checked) {
    $('#users tbody input[type="checkbox"]').not(checkbox).prop("checked", false);
    $("#users tbody tr td").removeClass("highlight");
    $(checkbox).closest("tr").find("td").addClass("highlight");
  } else {
    $(checkbox).closest("tr").find("td").removeClass("highlight");
  }
  updateButtonsState();
});

// Botón Editar
$("#editBtn").on("click", function () {
  var seleccionados = $('#users tbody input[type="checkbox"]:checked');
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
  $("#usersurnameEdit").val(data[2]);
  $("#emailEdit").val(data[3]);
  $("#nfcKeyEdit").val(data[4]);
  modalEdit.show();
});

// Save new user
$("#addUser").on("click", function () {
  var fields = [{
    sel: "#username",
    value: $("#username").val().trim()
  }, {
    sel: "#usersurname",
    value: $("#usersurname").val().trim()
  }, {
    sel: "#email",
    value: $("#email").val().trim()
  }, {
    sel: "#nfcKey",
    value: $("#nfcKey").val().trim()
  }];
  var formValid = true;

  // 1) Revisar cada campo y ajustar clases según contenido
  fields.forEach(function (c) {
    var $el = $(c.sel);

    // If it has text, remove the border-danger class and add borde-dark
    if (c.value) {
      $el.removeClass("border border-danger").addClass("border border-dark");
    } else {
      // If it is empty, remove any border-dark class and ignore de validation
      $el.removeClass("border border-dark").addClass("border border-danger");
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
        cancelButton: "btn btn-outline-dark rounded-0"
      }
    });
    return;
  }

  // 2) Validate email
  var $email = $("#email");
  var emailVal = fields[2].value;
  if (!(0, _utilsMin.validateEmail)(emailVal)) {
    $email.removeClass("border border-dark").addClass("border border-danger");
    Swal.fire({
      icon: "warning",
      title: "Email inválido",
      text: "Por favor, ingresa un email con formato correcto.",
      buttonsStyling: false,
      customClass: {
        confirmButton: "btn btn-dark rounded-0 ms-3",
        cancelButton: "btn btn-outline-dark rounded-0"
      }
    });
    return;
  } else {
    // Email correcto: aseguramos borde-dark
    $email.removeClass("border border-danger").addClass("border border-dark");
  }

  // 3) Todo válido: mostrar éxito, agregar la fila, limpiar formulario
  Swal.fire({
    icon: "success",
    title: "Usuario creado",
    text: "El usuario ha sido creado exitosamente.",
    buttonsStyling: false,
    customClass: {
      confirmButton: "btn btn-dark rounded-0 ms-3",
      cancelButton: "btn btn-outline-dark rounded-0"
    }
  });
  table.row.add(['<input type="checkbox" name="selectRow" />', fields[0].value, fields[1].value, emailVal, fields[3].value, 0]).draw(false);
  modalAdd.hide();
  $("#formAgregar")[0].reset();
  updateButtonsState();
});

// Edit user
$("#updateUser").on("click", function () {
  var fields = [{
    sel: "#usernameEdit",
    value: $("#usernameEdit").val().trim()
  }, {
    sel: "#usersurnameEdit",
    value: $("#usersurnameEdit").val().trim()
  }, {
    sel: "#emailEdit",
    value: $("#emailEdit").val().trim()
  }, {
    sel: "#nfcKeyEdit",
    value: $("#nfcKeyEdit").val().trim()
  }];
  var formValid = true;

  // 1) Revisar cada campo y ajustar clases según contenido
  fields.forEach(function (c) {
    var $el = $(c.sel);

    // Si tiene texto: quitar peligro y poner borde-dark
    if (c.value) {
      $el.removeClass("border border-danger").addClass("border border-dark");
    } else {
      // Si está vacío: quitar cualquier border-dark e ignorar validación
      $el.removeClass("border border-dark").addClass("border border-danger");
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
        cancelButton: "btn btn-outline-dark rounded-0"
      }
    });
    return;
  }

  // 2) Validate email
  var $email = $("#email");
  var emailVal = fields[2].value;
  if (!(0, _utilsMin.validateEmail)(emailVal)) {
    $email.removeClass("border border-dark").addClass("border border-danger");
    Swal.fire({
      icon: "warning",
      title: "Email inválido",
      text: "Por favor, ingresa un email con formato correcto.",
      buttonsStyling: false,
      customClass: {
        confirmButton: "btn btn-dark rounded-0 ms-3",
        cancelButton: "btn btn-outline-dark rounded-0"
      }
    });
    return;
  } else {
    // Email correcto: aseguramos borde-dark
    $email.removeClass("border border-danger").addClass("border border-dark");
  }

  // 3) Todo válido: mostrar éxito, agregar la fila, limpiar formulario
  Swal.fire({
    icon: "success",
    title: "Usuario actualizado",
    text: "El usuario ha sido actualizado exitosamente.",
    buttonsStyling: false,
    customClass: {
      confirmButton: "btn btn-dark rounded-0 ms-3",
      cancelButton: "btn btn-outline-dark rounded-0"
    }
  });
  table.row(rowSelected).data(['<input type="checkbox" name="selectRow" />', fields[0].value, fields[1].value, emailVal, fields[3].value, table.row(rowSelected).data()[5]]).draw(false);

  // Deseleccionar después de guardar edición
  rowSelected.find('input[type="checkbox"]').prop("checked", false);
  rowSelected.find("td").removeClass("highlight");
  updateButtonsState();
  modalEdit.hide();
});

// Delete user
$("#deleteBtn").on("click", function () {
  var selected = $('#users tbody input[type="checkbox"]:checked');
  if (selected.length !== 1) {
    Swal.fire({
      icon: "warning",
      title: "Registro no seleccionado",
      text: "Por favor, selecciona un registro para eliminar.",
      buttonsStyling: false,
      customClass: {
        confirmButton: "btn btn-dark rounded-0 ms-3",
        cancelButton: "btn btn-outline-dark rounded-0"
      }
    });
    return;
  }
  Swal.fire({
    title: "Eliminar usuario",
    text: "¿Está seguro que desea eliminar este usuario?",
    iconHtml: '<img src="../images/question-prompt.svg" width="80" height="80">',
    reverseButtons: true,
    showCancelButton: true,
    confirmButtonText: "Sí, Eliminar",
    cancelButtonText: "No, Cancelar",
    buttonsStyling: false,
    customClass: {
      icon: "border-0",
      confirmButton: "btn btn-dark rounded-0 ms-3",
      cancelButton: "btn btn-outline-dark rounded-0"
    }
  }).then(function (result) {
    if (result.isConfirmed) {
      var row = selected.closest("tr");
      table.row(row).remove().draw(false);
      updateButtonsState();
      Swal.fire({
        title: "Eliminado",
        text: "El usuario ha sido eliminado.",
        icon: "success",
        buttonsStyling: false,
        customClass: {
          confirmButton: "btn btn-dark rounded-0"
        }
      });
    }
  });
});

// Add plate to selected plates box
var platesAssigned = [];
$("#assignPlate").click(function (e) {
  e.preventDefault();
  var plate = $("#vehiclePlate").val();
  if (plate === "") {
    Swal.fire({
      icon: "warning",
      title: "Patente no seleccionada",
      text: "Por favor, selecciona una patente.",
      buttonsStyling: false,
      customClass: {
        confirmButton: "btn btn-dark rounded-0 ms-3",
        cancelButton: "btn btn-outline-dark rounded-0"
      }
    });
    return;
  } else {
    // Check if plate is already assigned
    if (platesAssigned.indexOf(plate) !== -1) {
      Swal.fire({
        icon: "warning",
        title: "Patente ya asignada",
        text: "Por favor, selecciona otra patente.",
        buttonsStyling: false,
        customClass: {
          confirmButton: "btn btn-dark rounded-0 ms-3",
          cancelButton: "btn btn-outline-dark rounded-0"
        }
      }).then(function () {
        $("#vehiclePlate").val("");
      });
    } else {
      platesAssigned.push(plate);
      var platePills = "<span class=\"badge text-bg-dark rounded-0 me-2 mb-2 p-2 fw-light fs-6\"><span>".concat(plate, "</span><a href=\"#\" class=\"ms-2 text-white text-decoration-none\" onclick=\"removePlate(this)\"\n                      >&#10005;</a\n                    ></span>");
      $("#platesSelectedBox").append(platePills);
      $("#vehiclePlate").val("");
    }
  }
});

// Save plates
$("#updateAssignDeassign").on("click", function () {
  Swal.fire({
    icon: "success",
    title: "Patentes asignadas",
    text: "Las asignaciones se han realizado exitosamente.",
    buttonsStyling: false,
    customClass: {
      confirmButton: "btn btn-dark rounded-0 ms-3",
      cancelButton: "btn btn-outline-dark rounded-0"
    }
  });
  modalAssignDeassign.hide();
});

// OTHER FUNCTIONS
var removePlate = function removePlate(el) {
  var plate = $(el).parent().find("span").text();

  // Delete plate from array
  var plateToRemove = platesAssigned.indexOf(plate);
  if (plateToRemove !== -1) {
    Swal.fire({
      title: "Deasignar patente",
      text: "¿Está seguro que desea deasignar esta patente?",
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
        platesAssigned.splice(plateToRemove, 1);
        $(el).parent().remove();
        Swal.fire({
          title: "Deasignación realizada",
          text: "La patente ha sido deasignada.",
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
//# sourceMappingURL=users-management.js.map