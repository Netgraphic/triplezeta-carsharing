const credentials = JSON.parse(localStorage.getItem("geotabAPI_credentials"));

const authentication = {
  credentials: {
    database: credentials.database,
    userName: credentials.userName,
    sessionId: credentials.sessionId,
  },
  path: "my.geotab.com",
};

const api = new GeotabApi(authentication);

// Datatable
const table = new DataTable("#users", {
  responsive: true,
  autoWidth: false,
  pagingType: "full_numbers",
  processing: true,
  serverSide: false,
  ajax: (data, callback, settings) => {
    let calls = [
      ["Get", { typeName: "User" }],
      [
        "Get",
        {
          typeName: "AddInData",
          search: { addInId: "a2C4ABQuLFkepPVf6-4OKAQ" },
        },
      ],
    ];

    let myMultiCall = api.multiCall(calls);

    myMultiCall
      .then(([users, addInData]) => {
        const now = new Date().toISOString();

        // Number of vehicles per user
        const vehiclesByUser = {};

        addInData.forEach((item) => {
          // Here it adjusts according to the actual structure of AddInData
          const usersList = item.details?.users || [];
          usersList.forEach((u) => {
            vehiclesByUser[u.id] = (vehiclesByUser[u.id] || 0) + 1;
          });
        });

        const rows = users
          .filter((user) => !user.activeTo || user.activeTo >= now)
          .map((user) => ({
            select: `<input type="checkbox" name="selectRow" value="${user.id}">`,
            userName: user.firstName || "",
            lastname: user.lastName || "",
            email: user.name || "",
            nfc: user.keys?.map((k) => k.serialNumber).join(" | ") || "",
            vehicles: vehiclesByUser[user.id] || 0,
          }));

        callback({ data: rows });
      })
      .catch((error) => {
        console.error(error);
        callback({ data: [] });
      });
  },
  columns: [
    {
      data: "select",
      orderable: false,
      createdCell: (td) => td.classList.add("align-middle"),
    },
    { data: "userName", createdCell: (td) => td.classList.add("align-middle") },
    { data: "lastname", createdCell: (td) => td.classList.add("align-middle") },
    { data: "email", createdCell: (td) => td.classList.add("align-middle") },
    { data: "nfc", createdCell: (td) => td.classList.add("align-middle") },
    { data: "vehicles", createdCell: (td) => td.classList.add("align-middle") },
  ],
  columnDefs: [{ orderable: false, targets: 0 }],
  order: [[1, "asc"]],
  language: {
    processing:
      '<div class="spinner-border text-secondary" role="status"><span class="visually-hidden">Cargando...</span></div>',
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
      previous: "&lt;",
    },
  },
});

// Modals
var modalAdd = new bootstrap.Modal(document.getElementById("modalAdd"));
var modalEdit = new bootstrap.Modal(document.getElementById("modalEdit"));
var modalAssignDeassign = new bootstrap.Modal(
  document.getElementById("modalAssignDeassign")
);

var rowSelected = null;

// Check disable status for buttons. Buttons are enabled only when a record is selected.
const updateButtonsState = () => {
  const seleccionados = $('#users tbody input[type="checkbox"]:checked');
  rowSelected = seleccionados.closest("tr");
  const data = table.row(rowSelected).data();

  // Edit only depends on there being exactly one row selected
  $("#editBtn").prop("disabled", seleccionados.length !== 1);

  // Assign/Deassign depends on selected row and non-empty nfc
  const assignEnabled =
    seleccionados.length === 1 &&
    data &&
    data.nfc !== null &&
    data.nfc !== undefined &&
    data.nfc !== "";

  $("#assignDeassignBtn").prop("disabled", !assignEnabled);
};

updateButtonsState();

// Only one row can be selected per time
$("#users tbody").on("change", 'input[type="checkbox"]', (e) => {
  const checkbox = e.target;
  if (checkbox.checked) {
    $('#users tbody input[type="checkbox"]')
      .not(checkbox)
      .prop("checked", false);
    $("#users tbody tr td").removeClass("highlight");
    $(checkbox).closest("tr").find("td").addClass("highlight");
  } else {
    $(checkbox).closest("tr").find("td").removeClass("highlight");
  }
  updateButtonsState();
});

// Edit button action
$("#editBtn").on("click", () => {
  let seleccionados = $('#users tbody input[type="checkbox"]:checked');
  if (seleccionados.length !== 1) {
    swalAlert(
      "warning",
      "Registro no seleccionado",
      "Por favor, selecciona un registro para editar."
    );

    return;
  }
  rowSelected = seleccionados.closest("tr");
  let data = table.row(rowSelected).data();
  let userID = $(data.select).val(); // Parse HTML string in order to read the value

  $("#usernameEdit").val(data.userName);
  $("#usersurnameEdit").val(data.lastname);
  $("#emailEdit").val(data.email);
  $("#nfcKeyEdit").val(data.nfc);
  $("#userID").val(userID);
  modalEdit.show();

  // Check if NFC field has a value or not in order to check the isDriver radio
  if ($("#nfcKeyEdit").val().trim() !== "") {
    $("input[name=isDriverEdit][value='true']")
      .prop("checked", true)
      .trigger("change");
  } else {
    $("input[name=isDriverEdit][value='false']")
      .prop("checked", true)
      .trigger("change");
  }
});

// Add plate to selected plates box
var platesAssigned = [];

// Assign / deassign button action
$("#assignDeassignBtn").on("click", () => {
  let seleccionados = $('#users tbody input[type="checkbox"]:checked');
  rowSelected = seleccionados.closest("tr");
  let data = table.row(rowSelected).data();
  let userID = $(data.select).val(); // Parse HTML string in order to read the value

  $("#datalistOptions").empty(); // Clear the datalist everytime that a new modal is open in order to avoid duplicated entries
  $("#userID_AssignDeassign").val(userID);
  $("#platesSelectedBox").html("");

  // Get plates and filter all the records that don't have the value licensePlate assigned

  let calls = [
    ["Get", { typeName: "Device" }],
    [
      "Get",
      {
        typeName: "User",
        search: { id: userID },
      },
    ],
  ];

  let myMultiCall = api.multiCall(calls);

  myMultiCall
    .then(([plates, user]) => {
      const datalistOptions = plates
        .map((plate) => ({
          licensePlate: plate.licensePlate,
        }))
        .filter(
          (filteredPlated, index, self) =>
            filteredPlated.licensePlate !== "" &&
            index ===
              self.findIndex(
                (x) => x.licensePlate === filteredPlated.licensePlate // Remove duplicates
              )
        );

      // Fill the datalist
      datalistOptions.map((plate) => {
        $("#datalistOptions").append(
          `<option value="${plate.licensePlate}"></option>`
        );
      });

      const userName = `${user[0].firstName} ${user[0].lastName}`;
      $("#userSelected").html(userName);
    })
    .catch((error) => {
      console.log(error);
    });

  // Display all the plates currently assigned to the selected user in the plates box
  api
    .call("Get", {
      typeName: "AddInData",
      search: {
        addInId: "a2C4ABQuLFkepPVf6-4OKAQ",
        whereClause: `users.[].id = "${userID}"`,
      },
    })
    .then((results) => {
      platesAssigned = []; // Clear array to avoid duplicates

      results.map((row) => {
        let deviceID = row["details"].device.id;

        // Fetch plate license number
        api
          .call("Get", {
            typeName: "Device",
            search: { id: deviceID },
            resultsLimit: 1,
          })
          .then((result) => {
            platesAssigned.push(result[0].licensePlate);
            $("#platesSelectedBox").html(""); // Clears the plates box in advance in order to avoid showing duplicated entries

            platesAssigned.map((plate) => {
              let platePills = `<span class="badge text-bg-dark rounded-0 me-2 mb-2 p-2 fw-light fs-6"><span>${plate}</span><a href="#" class="ms-2 text-white text-decoration-none" onclick="removePlate(this)"
              >&#10005;</a
            ></span>`;

              $("#platesSelectedBox").append(platePills);
            });

            if (platesAssigned.length > 1)
              $("#deassignAll").removeClass("d-none");
            else $("#deassignAll").addClass("d-none");
          })
          .catch((error) => {
            console.log(error);
          });
      });
    })
    .catch((err) => console.error(err));
});

// Save new user
$("#addUser").on("click", () => {
  let isDriver = $('input[name="isDriver"]:checked').val() === "true"; // Converts string to boolean
  let fields = [];

  if (isDriver) {
    fields = [
      { sel: "#username", value: $("#username").val().trim() },
      { sel: "#usersurname", value: $("#usersurname").val().trim() },
      { sel: "#email", value: $("#email").val().trim() },
      { sel: "#nfcKey", value: $("#nfcKey").val().trim() },
    ];
  } else {
    fields = [
      { sel: "#username", value: $("#username").val().trim() },
      { sel: "#usersurname", value: $("#usersurname").val().trim() },
      { sel: "#email", value: $("#email").val().trim() },
    ];
  }

  let formValid = true;

  // 1) Check every field and apply classes based on the content
  fields.forEach((c) => {
    const $el = $(c.sel);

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
    swalAlert(
      "warning",
      "Campos obligatorios",
      "Por favor, completa los campos resaltados en rojo."
    );

    return;
  }

  // 2) Validate email
  const $email = $("#email");
  const emailVal = fields[2].value;
  if (!validateEmail(emailVal)) {
    $email.removeClass("border border-dark").addClass("border border-danger");
    swalAlert(
      "warning",
      "Email inválido",
      "Por favor, ingresa un email con formato correcto."
    );

    return;
  } else {
    // Email correct: remove danger class
    $email.removeClass("border border-danger").addClass("border border-dark");
  }

  // Add normal user if the user is not a driver
  if (!isDriver) {
    // Save user data in the API
    api
      .call("Add", {
        typeName: "User",
        entity: {
          firstName: fields[0].value,
          lastName: fields[1].value,
          name: emailVal,
          password: "password1234",
          companyGroups: [{ id: "b2798" }],
          SecurityGroups: [
            { id: "GroupEverythingSecurityId", name: "**EverythingSecurity**" },
          ],
          isDriver: false,
        },
      })
      .then((result) => {
        console.log("Usuario agregado:", result);

        // 3) All valid: show success, add row, clear form
        swalAlert(
          "success",
          "Usuario creado",
          "El usuario ha sido creado exitosamente."
        );

        // Refresh datatable
        table.ajax.reload(null, false);

        modalAdd.hide();
        $("#formAdd")[0].reset();
        $("#nfcField").addClass("d-none");
        updateButtonsState();
      })
      .catch((err) => {
        console.error(err);

        swalAlert(
          "error",
          "Error",
          "Se ha producido un error al intentar agregar al usuario."
        );
      });
  } else {
    // In case that the user is a driver and has a NFCKey assigned, we save the driver record in the API
    api
      .call("Add", {
        typeName: "User",
        entity: {
          firstName: fields[0].value,
          lastName: fields[1].value,
          name: emailVal,
          password: "password1234",
          companyGroups: [{ id: "b2798" }],
          SecurityGroups: [
            { id: "GroupDriveUserSecurityId", name: "**DriveUserSecurity**" },
          ],
          isDriver: true,
          keys: [
            {
              driverKeyType: "Nfc",
              serialNumber: "TFUJ50",
            },
          ],
        },
      })
      .then((result) => {
        console.log("Usuario agregado:", result);

        // 3) All valid: show success, add row, clear form
        swalAlert(
          "success",
          "Usuario creado",
          "El usuario ha sido creado exitosamente."
        );

        // Refresh datatable
        table.ajax.reload(null, false);

        modalAdd.hide();
        $("#formAdd")[0].reset();
        $("#nfcField").addClass("d-none");
        updateButtonsState();
      })
      .catch((err) => {
        console.error(err);

        swalAlert(
          "error",
          "Error",
          "Se ha producido un error al intentar agregar al usuario."
        );
      });
  }
});

// Edit user
$("#updateUser").on("click", () => {
  let isDriver = $('input[name="isDriverEdit"]:checked').val() === "true"; // Converts string to boolean
  let fields = [];

  let isActive = true;
  let activeTo = "";

  let dateInactive = new Date();
  dateInactive.setDate(dateInactive.getDate() - 2); // Discounts days in order to set an earlier date than TODAY and deactivate a user
  let dateISOInactive = dateInactive.toISOString();

  let dateActive = new Date("2050-01-01T00:00:00.000Z"); // Sets a later date than TODAY in order to activate a user
  let dateISOActive = dateActive.toISOString();

  if ($("#userActive").is(":checked")) isActive = true;
  else isActive = false;

  if (isActive) activeTo = dateISOActive;
  else activeTo = dateISOInactive;

  if (isDriver) {
    fields = [
      { sel: "#usernameEdit", value: $("#usernameEdit").val().trim() },
      { sel: "#usersurnameEdit", value: $("#usersurnameEdit").val().trim() },
      { sel: "#emailEdit", value: $("#emailEdit").val().trim() },
      { sel: "#nfcKeyEdit", value: $("#nfcKeyEdit").val().trim() },
      { sel: "#userID", value: $("#userID").val().trim() },
    ];
  } else {
    fields = [
      { sel: "#usernameEdit", value: $("#usernameEdit").val().trim() },
      { sel: "#usersurnameEdit", value: $("#usersurnameEdit").val().trim() },
      { sel: "#emailEdit", value: $("#emailEdit").val().trim() },
      { sel: "#userID", value: $("#userID").val().trim() },
    ];
  }

  let formValid = true;

  // 1) Check every field and apply classes based on the content
  fields.forEach((c) => {
    const $el = $(c.sel);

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
    swalAlert(
      "warning",
      "Campos obligatorios",
      "Por favor, completa los campos resaltados en rojo."
    );

    return;
  }

  // 2) Validate email
  const $email = $("#email");
  const emailVal = fields[2].value;
  if (!validateEmail(emailVal)) {
    $email.removeClass("border border-dark").addClass("border border-danger");

    swalAlert(
      "warning",
      "Email inválido",
      "Por favor, ingresa un email con formato correcto."
    );

    return;
  } else {
    // Valid email: we restore the dark border
    $email.removeClass("border border-danger").addClass("border border-dark");
  }

  // Edit normal user if the user is not a driver
  if (!isDriver) {
    // Update user data in the API
    api
      .call("Set", {
        typeName: "User",
        entity: {
          id: fields[3].value,
          firstName: fields[0].value,
          lastName: fields[1].value,
          name: emailVal,
          activeTo,
          password: "password1234",
          companyGroups: [{ id: "b2798" }],
          SecurityGroups: [
            { id: "GroupEverythingSecurityId", name: "**EverythingSecurity**" },
          ],
          isDriver: false,
        },
      })
      .then((result) => {
        console.log("Usuario actualizado:", result);

        // 3) All valid: show success, add row, clear form
        swalAlert(
          "success",
          "Usuario actualizado",
          "El usuario ha sido actualizado exitosamente."
        );

        // Refresh datatable
        table.ajax.reload(null, false);

        // Deselect after saving edit
        rowSelected.find('input[type="checkbox"]').prop("checked", false);
        rowSelected.find("td").removeClass("highlight");
        updateButtonsState();
        modalEdit.hide();
      })
      .catch((err) => {
        console.error(err);

        swalAlert(
          "error",
          "Error",
          "Se ha producido un error al intentar actualizar al usuario."
        );
      });
  } else {
    // In case that the user is a driver and has a NFCKey assigned, we save the driver record in the API
    api
      .call("Set", {
        typeName: "User",
        entity: {
          id: fields[4].value,
          firstName: fields[0].value,
          lastName: fields[1].value,
          name: emailVal,
          activeTo,
          password: "password1234",
          companyGroups: [{ id: "b2798" }],
          SecurityGroups: [
            { id: "GroupDriveUserSecurityId", name: "**DriveUserSecurity**" },
          ],
          isDriver: true,
          keys: [
            {
              driverKeyType: "Nfc",
              serialNumber: "TFUJ50",
            },
          ],
        },
      })
      .then((result) => {
        console.log("Usuario actualizado:", result);

        // 3) All valid: show success, add row, clear form
        swalAlert(
          "success",
          "Usuario actualizado",
          "El usuario ha sido actualizado exitosamente."
        );

        // Refresh datatable
        table.ajax.reload(null, false);

        // Deselect after saving edit
        rowSelected.find('input[type="checkbox"]').prop("checked", false);
        rowSelected.find("td").removeClass("highlight");
        updateButtonsState();
        modalEdit.hide();
      })
      .catch((err) => {
        console.error(err);

        swalAlert(
          "error",
          "Error",
          "Se ha producido un error al intentar actualizar al usuario."
        );
      });
  }
});

// Assign vehicles to user
$("#assignPlate").click((e) => {
  e.preventDefault();
  let plate = $("#vehiclePlate").val();

  if (plate === "") {
    swalAlert(
      "warning",
      "Patente no seleccionada",
      "Por favor, selecciona una patente."
    );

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
          cancelButton: "btn btn-outline-dark rounded-0",
        },
      }).then(() => {
        $("#vehiclePlate").val("");
      });
    } else {
      platesAssigned.push(plate);
      let platePills = `<span class="badge text-bg-dark rounded-0 me-2 mb-2 p-2 fw-light fs-6"><span>${plate}</span><a href="#" class="ms-2 text-white text-decoration-none" onclick="removePlate(this)"
                      >&#10005;</a
                    ></span>`;

      $("#platesSelectedBox").append(platePills);
      $("#vehiclePlate").val("");
      $("#updateAssignDeassign").prop("disabled", false);

      if (platesAssigned.length > 1) $("#deassignAll").removeClass("d-none");
      else $("#deassignAll").addClass("d-none");
    }
  }
});

// Save plates
$("#updateAssignDeassign").on("click", () => {
  let driverKey = "TFUJ50";
  let userID = $("#userID_AssignDeassign").val();

  // Fetch all the plates assigned in the plates box
  platesAssigned.map((plate) => {
    // Get plates IDs
    api
      .call("Get", {
        typeName: "Device",
        search: { licensePlate: plate },
        resultsLimit: 1,
      })
      .then((result) => {
        let plateID = result[0].id;
        let deviceName = result[0].name;
        let now = new Date().toISOString();

        api
          .call("Get", {
            typeName: "User",
            search: {
              id: userID,
            },
            resultsLimit: 1,
          })
          .then((results) => {
            let userName = results[0].firstName;
            let nfcId = results[0].keys[0].id;
            let keyId = results[0].keys[0].keyId;

            api
              .call("Get", {
                typeName: "AddInData",
                search: {
                  addInId: "a2C4ABQuLFkepPVf6-4OKAQ",
                  whereClause: `device.id = "${plateID}"`,
                },
              })
              .then((results) => {
                // Adds only the plates that haven't been already assigned to the user yet
                if (results.length === 0) {
                  api
                    .call("Add", {
                      typeName: "AddInData",
                      entity: {
                        addInId: "a2C4ABQuLFkepPVf6-4OKAQ",
                        groups: [
                          {
                            id: "GroupDriverActivityGroupId",
                          },
                        ],
                        details: {
                          date: now,
                          device: {
                            id: plateID,
                            name: deviceName,
                          },
                          users: [
                            {
                              id: userID,
                              name: userName,
                              nfc: {
                                driverKeyType: "Nfc",
                                id: nfcId,
                                keyId: keyId,
                                serialNumber: driverKey,
                              },
                            },
                          ],
                        },
                      },
                    })
                    .then(() => {
                      // Refresh datatable
                      table.ajax.reload(null, false);

                      swalAlert(
                        "success",
                        "Patentes asignadas",
                        "Las asignaciones se han realizado exitosamente."
                      );

                      $(
                        "#editBtn, #assignDeassignBtn, #updateAssignDeassign"
                      ).prop("disabled", true);

                      modalAssignDeassign.hide();
                    })
                    .catch((error) => {
                      console.log(error);

                      swalAlert(
                        "error",
                        "Error",
                        "Se ha producido un error al intentar asignar las patentes."
                      );
                    });
                }
              })
              .catch((error) => console.log(error));
          })
          .catch((error) => console.error(error));
      })
      .catch((error) => {
        console.log(error);
      });
  });
});

// Deassign all plates action button
$("#deassignAll").on("click", (e) => {
  e.preventDefault();
  let userID = $("#userID_AssignDeassign").val();

  Swal.fire({
    title: "Deasignar patentes",
    text: "¿Estás seguro que deseas deasignar todas las patentes?",
    iconHtml:
      '<img src="../images/question-prompt.svg" width="80" height="80">',
    reverseButtons: true,
    showCancelButton: true,
    confirmButtonText: "Sí, Deasignar",
    cancelButtonText: "No, Cancelar",
    buttonsStyling: false,
    customClass: {
      icon: "border-0",
      confirmButton: "btn btn-dark rounded-0 ms-3",
      cancelButton: "btn btn-outline-dark rounded-0",
    },
  }).then((result) => {
    if (result.isConfirmed) {
      platesAssigned = [];
      $("#platesSelectedBox").html("");
      $("#deassignAll").addClass("d-none");

      api
        .call("Get", {
          typeName: "AddInData",
          search: {
            addInId: "a2C4ABQuLFkepPVf6-4OKAQ",
            whereClause: `users.[].id = "${userID}"`,
          },
        })
        .then((results) => {
          results.map((plate) => {
            api
              .call("Remove", {
                typeName: "AddInData",
                entity: { id: plate.id },
              })
              .then(() => {
                // Refresh datatable
                table.ajax.reload(null, false);
                $("#editBtn, #assignDeassignBtn").prop("disabled", true);
                modalAssignDeassign.hide();

                swalAlert(
                  "success",
                  "Deasignación realizada",
                  "Todas las patentes han sido deasignadas."
                );
              })
              .catch(() => {
                swalAlert(
                  "error",
                  "Error",
                  "Se ha producido un error al intentar deasignar las patentes."
                );
              });
          });
        })
        .catch((error) => console.log(error));
    }
  });
});

// OTHER FUNCTIONS
const removePlate = (el) => {
  let plate = $(el).parent().find("span").text();

  // Delete plate from array
  const plateToRemove = platesAssigned.indexOf(plate);

  if (plateToRemove !== -1) {
    Swal.fire({
      title: "Deasignar patente",
      text: "¿Estás seguro que deseas deasignar esta patente?",
      iconHtml:
        '<img src="../images/question-prompt.svg" width="80" height="80">',
      reverseButtons: true,
      showCancelButton: true,
      confirmButtonText: "Sí, Deasignar",
      cancelButtonText: "No, Cancelar",
      buttonsStyling: false,
      customClass: {
        icon: "border-0",
        confirmButton: "btn btn-dark rounded-0 ms-3",
        cancelButton: "btn btn-outline-dark rounded-0",
      },
    }).then((result) => {
      if (result.isConfirmed) {
        // Fetch plate ID
        api
          .call("Get", {
            typeName: "Device",
            search: { licensePlate: plate },
            resultsLimit: 1,
          })
          .then((result) => {
            api
              .call("Get", {
                typeName: "AddInData",
                search: {
                  addInId: "a2C4ABQuLFkepPVf6-4OKAQ",
                  whereClause: `device.id = "${result[0].id}"`,
                },
              })
              .then((result) => {
                if (result.length === 0) {
                  platesAssigned.splice(plateToRemove, 1);
                  $(el).parent().remove();
                } else {
                  let id = result[0].id;

                  api
                    .call("Remove", {
                      typeName: "AddInData",
                      entity: { id },
                    })
                    .then(() => {
                      platesAssigned.splice(plateToRemove, 1);
                      $(el).parent().remove();

                      // Refresh datatable
                      table.ajax.reload(null, false);

                      if (platesAssigned.length > 1)
                        $("#deassignAll").removeClass("d-none");
                      else $("#deassignAll").addClass("d-none");

                      if (platesAssigned.length === 0) {
                        $("#editBtn, #assignDeassignBtn").prop(
                          "disabled",
                          true
                        );
                        modalAssignDeassign.hide();
                      }

                      swalAlert(
                        "success",
                        "Deasignación realizada",
                        "La patente ha sido deasignada."
                      );
                    })
                    .catch(() => {
                      swalAlert(
                        "error",
                        "Error",
                        "Se ha producido un error al intentar deasignar la patente."
                      );
                    });
                }
              })
              .catch((error) => console.log(error));
          })
          .catch((error) => console.log(error));
      }
    });
  }
};
