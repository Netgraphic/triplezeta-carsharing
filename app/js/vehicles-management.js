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

const table = new DataTable("#vehicles", {
  responsive: true,
  autoWidth: false,
  columnDefs: [{ orderable: false, targets: 0 }],
  order: [[1, "asc"]],
  pagingType: "full_numbers",
  processing: true,
  serverSide: false,
  ajax: (data, callback, settings) => {
    let calls = [
      ["Get", { typeName: "Device" }],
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
      .then(([devices, addInData]) => {
        const seen = new Set(); // Set to verify plates and avoid duplicates

        // Number of users per vehicle
        const usersByPlate = {};

        addInData.forEach((item) => {
          const usersArray = item.details?.users || [];
          const deviceId = item.details?.device?.id;

          if (deviceId) {
            usersByPlate[deviceId] =
              (usersByPlate[deviceId] || 0) + usersArray.length;
          }
        });

        const rows = devices
          .map((plate) => ({
            select: `<input type="checkbox" name="selectRow" value="${plate.id}">`,
            plate: plate.licensePlate || "",
            serial: plate.serialNumber || "",
            vin: plate.engineVehicleIdentificationNumber || "",
            parameter: Array.isArray(plate.customParameters)
              ? plate.customParameters
                  .map((parameter) => {
                    if (parameter.description === "Driver List") {
                      if (parameter.isEnabled) {
                        return `<span
                        class="badge rounded-pill text-bg-success text-white d-inline-block"
                        style="width: 40px; height: 25px; line-height: 19px;"
                      >${parameter.bytes}</span>`;
                      } else {
                        return `<span
                        class="badge rounded-pill text-bg-warning text-white d-inline-block"
                        style="width: 40px; height: 25px; line-height: 19px;"
                      >${parameter.bytes}</span>`;
                      }
                    }
                    if (
                      parameter.description !== "Driver List" &&
                      parameter.bytes === "CA=="
                    ) {
                      return `<span
                        class="badge rounded-pill text-bg-danger text-white d-inline-block"
                        style="width: 40px; height: 25px; line-height: 19px;"
                      >${parameter.bytes}</span>`;
                    }
                  })
                  .join(" ")
              : "",
            users: usersByPlate[plate.id] || 0,
          }))
          .filter(
            (row) =>
              row.plate !== "" && !seen.has(row.plate) && seen.add(row.plate)
          );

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
    { data: "plate", createdCell: (td) => td.classList.add("align-middle") },
    { data: "serial", createdCell: (td) => td.classList.add("align-middle") },
    { data: "vin", createdCell: (td) => td.classList.add("align-middle") },
    {
      data: "parameter",
      createdCell: (td) => td.classList.add("align-middle"),
    },
    { data: "users", createdCell: (td) => td.classList.add("align-middle") },
  ],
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

var modalAssignDeassign = new bootstrap.Modal(
  document.getElementById("modalAssignDeassign")
);
var rowSelected = null;

// Check disable status for buttons
const updateButtonsState = () => {
  var seleccionados = $(
    '#vehicles tbody input[type="checkbox"]:checked'
  ).length;
  $("#assignDeassignBtn").prop("disabled", seleccionados !== 1);
  $("#sendParameterBtn").prop("disabled", seleccionados !== 1);
  $("#removeParameterBtn").prop("disabled", seleccionados !== 1);
};

updateButtonsState();

// Only one row can be selected per time
$("#vehicles tbody").on("change", 'input[type="checkbox"]', (e) => {
  const checkbox = e.target;
  if (checkbox.checked) {
    $('#vehicles tbody input[type="checkbox"]')
      .not(checkbox)
      .prop("checked", false);
    $("#vehicles tbody tr td").removeClass("highlight");
    $(checkbox).closest("tr").find("td").addClass("highlight");
  } else {
    $(checkbox).closest("tr").find("td").removeClass("highlight");
  }
  updateButtonsState();
});

// Add user to selected users box
var usersAssigned = [];

// Assign / Deassign button action
$("#assignDeassignBtn").on("click", () => {
  let seleccionados = $('#vehicles tbody input[type="checkbox"]:checked');
  rowSelected = seleccionados.closest("tr");
  let data = table.row(rowSelected).data();
  let plateID = $(data.select).val(); // Parse HTML string in order to read the value

  $("#datalistOptions").empty(); // Clear the datalist everytime that a new modal is open in order to avoid duplicated entries
  $("#plateID_AssignDeassign").val(plateID);
  $("#usersSelectedBox").html("");
  usersAssigned = [];

  // Get active users that are drivers and have assigned NFC

  let calls = [
    ["Get", { typeName: "User" }],
    [
      "Get",
      {
        typeName: "Device",
        search: { id: plateID },
      },
    ],
  ];

  let myMultiCall = api.multiCall(calls);

  myMultiCall
    .then(([users, vehicle]) => {
      const now = new Date();
      const seen = new Set();

      const datalistOptions = users
        .map((user) => ({
          firstName: user.firstName,
          lastName: user.lastName,
          activeTo: user.activeTo,
          userName: `${user.firstName} ${user.lastName}`,
          isDriver: user.isDriver,
          nfc: Array.isArray(user.keys)
            ? user.keys.map((key) => key.serialNumber).join(" | ")
            : "",
          id: user.id,
        }))
        .filter(
          (row) =>
            row.activeTo &&
            new Date(row.activeTo) > now &&
            row.isDriver &&
            row.nfc !== ""
        )
        .filter((row) => {
          const fullName = row.userName;
          if (seen.has(fullName)) return false;

          seen.add(fullName);
          return true;
        });

      // Fill the datalist
      datalistOptions.map((user) => {
        $("#datalistOptions").append(
          `<option value="${user.userName}" data-id="${user.id}"></option>`
        );
      });

      $("#plateSelected").html(vehicle[0].licensePlate);
    })
    .catch((error) => console.log(error));

  // Display all the users currently assigned to the selected vehicle in the plates box
  api
    .call("Get", {
      typeName: "AddInData",
      search: {
        addInId: "a2C4ABQuLFkepPVf6-4OKAQ",
        whereClause: `device.id = "${plateID}"`,
      },
    })
    .then((results) => {
      usersAssigned = []; // Clear array to avoid duplicates
      $("#usersSelectedBox").html(""); // Clear users selection box

      results.forEach((row) => {
        const users = row.details?.users || [];

        users.forEach((user) => {
          let userID = user.id;

          // Fetch user's fullname
          api
            .call("Get", {
              typeName: "User",
              search: { id: userID },
              resultsLimit: 1,
            })
            .then((result) => {
              let userName = `${result[0].firstName} ${result[0].lastName}`;

              let userPills = `<span class="badge text-bg-dark rounded-0 me-2 mb-2 p-2 fw-light fs-6">
                <span>${userName}</span>
                <a href="#" class="ms-2 text-white text-decoration-none" 
                   onclick="removeUser(this, '${userID}', '${plateID}')">
                  &#10005;
                </a>
              </span>`;

              $("#usersSelectedBox").append(userPills);
              usersAssigned.push(userName);

              if (usersAssigned.length > 1)
                $("#deassignAll").removeClass("d-none");
              else $("#deassignAll").addClass("d-none");
            })
            .catch((error) => {
              console.log(error);
            });
        });
      });
    })
    .catch((error) => console.log(error));
});

// Assign users to vehicles
$("#assignUser").click((e) => {
  e.preventDefault();
  let user = $("#userAssigned").val();

  if (user === "") {
    swalAlert(
      "warning",
      "Usuario no seleccionado",
      "Por favor, selecciona un usuario."
    );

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
          cancelButton: "btn btn-outline-dark rounded-0",
        },
      }).then(() => {
        $("#userAssigned").val("");
      });
    } else {
      usersAssigned.push(user);
      let userPills = `<span class="badge text-bg-dark rounded-0 me-2 mb-2 p-2 fw-light fs-6"><span>${user}</span><a href="#" class="ms-2 text-white text-decoration-none" onclick="removeUser(this)"
                      >&#10005;</a
                    ></span>`;

      $("#usersSelectedBox").append(userPills);
      $("#userAssigned").val("");
      $("#updateAssignDeassign").prop("disabled", false);

      if (usersAssigned.length > 1) $("#deassignAll").removeClass("d-none");
      else $("#deassignAll").addClass("d-none");
    }
  }
});

// Save users
$("#updateAssignDeassign").on("click", () => {
  let driverKey = "TFUJ50";
  let plateID = $("#plateID_AssignDeassign").val();

  // First, get AddInData for this plate
  api
    .call("Get", {
      typeName: "AddInData",
      search: {
        addInId: "a2C4ABQuLFkepPVf6-4OKAQ",
        whereClause: `device.id = "${plateID}"`,
      },
    })
    .then((results) => {
      let now = new Date().toISOString();
      let addInData = results[0] || null;
      let existingUsers = addInData?.details?.users || [];

      let usersToAdd = [];
      let processed = 0;

      // Loop through usersAssigned and prepare new users
      usersAssigned.forEach((userName) => {
        let selectedOption = $(
          "#datalistOptions option[value='" + userName + "']"
        );

        let userID = selectedOption.data("id");

        const exists = existingUsers.some((u) => u.id === userID);
        if (!exists) {
          api
            .call("Get", {
              typeName: "User",
              search: { id: userID },
              resultsLimit: 1,
            })
            .then((userResult) => {
              let user = userResult[0];
              usersToAdd.push({
                id: userID,
                name: `${user.firstName} ${user.lastName}`,
                nfc: {
                  driverKeyType: "Nfc",
                  keyId: user.keys[0].keyId,
                  serialNumber: driverKey,
                  id: user.keys[0].id,
                },
              });
            })
            .finally(() => {
              processed++;
              if (processed === usersAssigned.length) {
                // All users processed, now update or add
                if (addInData) {
                  // If a record is found with the plateID given, update it
                  let updatedUsers = [...existingUsers, ...usersToAdd];

                  api
                    .call("Set", {
                      typeName: "AddInData",
                      entity: {
                        addInId: addInData.addInId,
                        id: addInData.id,
                        groups: addInData.groups || [{ id: "GroupCompanyId" }],
                        details: {
                          ...addInData.details,
                          date: now,
                          users: updatedUsers,
                        },
                      },
                    })
                    .then(() => {
                      // Refresh datatable
                      table.ajax.reload(null, false);

                      swalAlert(
                        "success",
                        "Usuarios asignados",
                        "Los usuarios se han asignado exitosamente."
                      );
                      modalAssignDeassign.hide();
                    })
                    .catch((error) => {
                      console.log(error);
                      swalAlert(
                        "error",
                        "Error",
                        "Se ha producido un error al asignar los usuarios a esta patente."
                      );
                    });
                } else {
                  // If NO record is found, create a new one
                  if (usersToAdd.length === 0) return;

                  api
                    .call("Get", {
                      typeName: "Device",
                      search: { id: plateID },
                      resultsLimit: 1,
                    })
                    .then((deviceResult) => {
                      api
                        .call("Add", {
                          typeName: "AddInData",
                          entity: {
                            addInId: "a2C4ABQuLFkepPVf6-4OKAQ",
                            groups: [{ id: "GroupDriverActivityGroupId" }],
                            details: {
                              date: now,
                              device: {
                                id: plateID,
                                name: deviceResult[0].name,
                              },
                              users: usersToAdd,
                            },
                          },
                        })
                        .then(() => {
                          // Refresh datatable
                          table.ajax.reload(null, false);

                          swalAlert(
                            "success",
                            "Usuarios asignados",
                            "Los usuarios se han asignado a la patente exitosamente."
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
                            "Se ha producido un error al intentar asignar los usuarios."
                          );
                        });
                    })
                    .catch((error) => console.log(error));
                }
              }
            })
            .catch((error) => console.log(error));
        } else {
          processed++;
        }
      });
    })
    .catch((error) => console.log(error));
});

// Send XML parameters
$("#sendParameterBtn").on("click", () => {
  let seleccionados = $('#vehicles tbody input[type="checkbox"]:checked');
  rowSelected = seleccionados.closest("tr");
  let data = table.row(rowSelected).data();
  let plateID = $(data.select).val(); // Parse HTML string in order to read the value

  // Parameter values
  let customParameters = {
    description: "Driver List",
    offset: 11,
    bytes: "CA==",
    isEnabled: true,
  };

  Swal.fire({
    title: "Enviar parámetro",
    text: "¿Está seguro de que desea enviar el parámetro XML al servidor?",
    iconHtml:
      '<img src="../images/question-prompt.svg" width="80" height="80">',
    reverseButtons: true,
    showCancelButton: true,
    confirmButtonText: "Sí, Enviar",
    cancelButtonText: "No, Cancelar",
    buttonsStyling: false,
    customClass: {
      icon: "border-0",
      confirmButton: "btn btn-dark rounded-0 ms-3",
      cancelButton: "btn btn-outline-dark rounded-0",
    },
  }).then((result) => {
    if (result.isConfirmed) {
      // Get the device
      api
        .call("Get", { typeName: "Device", search: { id: plateID } })
        .then((device) => {
          let vehicle = device[0];

          // Ensure customParameters exists
          let currentCustomParameters = Array.isArray(vehicle.customParameters)
            ? vehicle.customParameters
            : [];

          // Check if the parameter already exists
          if (!currentCustomParameters.some((p) => p.bytes === "CA==")) {
            // Add new parameter
            currentCustomParameters.push(customParameters);

            // Update device with id and full object
            api
              .call("Set", {
                typeName: "Device",
                entity: {
                  id: vehicle.id,
                  ...vehicle,
                  customParameters: currentCustomParameters,
                },
              })
              .then(() => {
                Swal.fire({
                  title: "Parámetro enviado",
                  text: "Los datos han sido enviados correctamente.",
                  icon: "success",
                  buttonsStyling: false,
                  customClass: {
                    confirmButton: "btn btn-dark rounded-0",
                  },
                });

                // Refresh datatable
                table.ajax.reload(null, false);
              })
              .catch((error) => {
                console.log(error);
                Swal.fire({
                  title: "Error",
                  text: "Se ha producido un error al enviar el parámetro.",
                  icon: "error",
                  buttonsStyling: false,
                  customClass: {
                    confirmButton: "btn btn-dark rounded-0",
                  },
                });
              });
          } else {
            let target = currentCustomParameters.find(
              (p) => p.bytes === "CA=="
            );

            // Parameter is enabled again in case that exists but is disabled
            if (target) {
              target.isEnabled = true;
            }

            if (target.description !== "Driver List") {
              target.description = "Driver List";
            }

            api
              .call("Set", {
                typeName: "Device",
                entity: {
                  id: vehicle.id,
                  ...vehicle,
                  customParameters: currentCustomParameters,
                },
              })
              .then(() => {
                Swal.fire({
                  title: "Parámetro enviado",
                  text: "Los datos han sido enviados correctamente.",
                  icon: "success",
                  buttonsStyling: false,
                  customClass: {
                    confirmButton: "btn btn-dark rounded-0",
                  },
                });

                // Refresh datatable
                table.ajax.reload(null, false);
              })
              .catch((error) => {
                console.log(error);
                Swal.fire({
                  title: "Error",
                  text: "Se ha producido un error al enviar el parámetro.",
                  icon: "error",
                  buttonsStyling: false,
                  customClass: {
                    confirmButton: "btn btn-dark rounded-0",
                  },
                });
              });
          }
        })
        .catch((error) => console.log(error));
    }
  });
});

// Remove XML parameters
$("#removeParameterBtn").on("click", () => {
  let seleccionados = $('#vehicles tbody input[type="checkbox"]:checked');
  rowSelected = seleccionados.closest("tr");
  let data = table.row(rowSelected).data();
  let plateID = $(data.select).val(); // Parse HTML string in order to read the value

  Swal.fire({
    title: "Desactivar parámetro",
    text: "¿Está seguro de que desea desactivar el parámetro XML del servidor?",
    iconHtml:
      '<img src="../images/question-prompt.svg" width="80" height="80">',
    reverseButtons: true,
    showCancelButton: true,
    confirmButtonText: "Sí, Desactivar",
    cancelButtonText: "No, Cancelar",
    buttonsStyling: false,
    customClass: {
      icon: "border-0",
      confirmButton: "btn btn-dark rounded-0 ms-3",
      cancelButton: "btn btn-outline-dark rounded-0",
    },
  }).then((result) => {
    if (result.isConfirmed) {
      // Get the device
      api
        .call("Get", { typeName: "Device", search: { id: plateID } })
        .then((device) => {
          let vehicle = device[0];

          // Ensure customParameters exists
          let currentCustomParameters = Array.isArray(vehicle.customParameters)
            ? vehicle.customParameters
            : [];

          // Check if the parameter already exists
          if (
            currentCustomParameters.some((p) => p.description === "Driver List")
          ) {
            let target = currentCustomParameters.find(
              (p) => p.description === "Driver List"
            );

            // Parameter is disabled
            if (target) {
              target.isEnabled = false;
            }

            api
              .call("Set", {
                typeName: "Device",
                entity: {
                  id: vehicle.id,
                  ...vehicle,
                  customParameters: currentCustomParameters,
                },
              })
              .then(() => {
                Swal.fire({
                  title: "Parámetro desactivado",
                  text: "Parámetro desactivado correctamente.",
                  icon: "success",
                  buttonsStyling: false,
                  customClass: {
                    confirmButton: "btn btn-dark rounded-0",
                  },
                });

                // Refresh datatable
                table.ajax.reload(null, false);
              })
              .catch((error) => {
                console.log(error);
                Swal.fire({
                  title: "Error",
                  text: "Se ha producido un error al desactivar el parámetro.",
                  icon: "error",
                  buttonsStyling: false,
                  customClass: {
                    confirmButton: "btn btn-dark rounded-0",
                  },
                });
              });
          } else {
            console.log("Parameter not found");
          }
        })
        .catch((error) => console.log(error));
    }
  });
});

// Deassign all plates action button
$("#deassignAll").on("click", (e) => {
  e.preventDefault();
  let plateID = $("#plateID_AssignDeassign").val();

  Swal.fire({
    title: "Deasignar usuarios",
    text: "¿Estás seguro que deseas deasignar todos los usuarios?",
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
      usersAssigned = [];
      $("#usersSelectedBox").html("");
      $("#deassignAll").addClass("d-none");

      api
        .call("Get", {
          typeName: "AddInData",
          search: {
            addInId: "a2C4ABQuLFkepPVf6-4OKAQ",
            whereClause: `device.id = "${plateID}"`,
          },
        })
        .then((results) => {
          let addInDataId = results[0]?.id;

          // Then, remove the AddInData record
          api
            .call("Remove", {
              typeName: "AddInData",
              entity: { id: addInDataId },
            })
            .then(() => {
              // Refresh datatable
              table.ajax.reload(null, false);
              $("#assignDeassignBtn").prop("disabled", true);
              modalAssignDeassign.hide();

              swalAlert(
                "success",
                "Deasignación realizada",
                "Todos los usuarios han sido deasignados."
              );
            })
            .catch(() => {
              swalAlert(
                "error",
                "Error",
                "Se ha producido un error al intentar deasignar los usuarios."
              );
            });
        })
        .catch((error) => console.log(error));
    }
  });
});

// OTHER FUNCTIONS
const removeUser = (el, userID = null, plateID = null) => {
  let user = $(el).parent().find("span").text();
  // Delete user from array
  const userToRemove = usersAssigned.indexOf(user);
  console.log(usersAssigned);

  if (userToRemove !== -1) {
    Swal.fire({
      title: "Deasignar usuario",
      text: "¿Está seguro que desea deasignar este usuario?",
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
        api
          .call("Get", {
            typeName: "AddInData",
            search: {
              addInId: "a2C4ABQuLFkepPVf6-4OKAQ",
              whereClause: `device.id = "${plateID}"`,
            },
          })
          .then((results) => {
            if (results.length === 0) {
              usersAssigned.splice(userToRemove, 1);
              $(el).parent().remove();
            } else {
              let addInDataId = results[0].id;
              let users = results[0]["details"].users;

              // Remove selected user from users array
              users = users.filter((u) => u.id !== userID);

              if (users.length === 0) {
                // If there are no users left, remove the whole AddInData record
                api
                  .call("Remove", {
                    typeName: "AddInData",
                    entity: { id: addInDataId },
                  })
                  .then(() => {
                    usersAssigned.splice(userToRemove, 1);
                    $(el).parent().remove();

                    //Refresh datatable
                    table.ajax.reload(null, false);
                    $("#assignDeassignBtn").prop("disabled", true);
                    modalAssignDeassign.hide();
                  });
              } else {
                // Update AddInData record without the user deassigned
                api
                  .call("Set", {
                    typeName: "AddInData",
                    entity: {
                      addInId: "a2C4ABQuLFkepPVf6-4OKAQ",
                      id: addInDataId,
                      groups: [
                        {
                          id: "GroupCompanyId",
                        },
                      ],
                      details: {
                        users: users,
                      },
                    },
                  })
                  .then(() => {
                    usersAssigned.splice(userToRemove, 1);
                    $(el).parent().remove();

                    //Refresh datatable
                    table.ajax.reload(null, false);

                    if (usersAssigned.length <= 1)
                      $("#deassignAll").addClass("d-none");

                    swalAlert(
                      "success",
                      "Deasignación realizada",
                      "El usuario ha sido deasignado."
                    );
                  })
                  .catch((error) => {
                    console.log(error);
                    swalAlert(
                      "error",
                      "Error",
                      "Se ha producido un error al intentar deasignar el usuario."
                    );
                  });
              }
            }
          })
          .catch((error) => console.log(error));
      }
    });
  }
};
