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

// Get data
api
  .call("Get", {
    typeName: "Audit",
    resultsLimit: 100,
  })
  .then((result) => {
    const today = new Date().toISOString();
    const rows = result
      .map((audit) => ({
        userName: audit.userName,
        actionName: audit.name,
        dateTimeNoFormat: audit.dateTime,
        dateTime: new Date(audit.dateTime).toLocaleString("es-ES", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        comment: audit.comment,
      }))
      .filter((row) => row.dateTimeNoFormat === today);

    // Generate datatable with data obtained from the API
    new DataTable("#log", {
      data: rows,
      columns: [
        {
          data: "userName",
          createdCell: (td) => td.classList.add("align-middle"),
        },
        {
          data: "actionName",
          createdCell: (td) => td.classList.add("align-middle"),
        },
        {
          data: "dateTime",
          createdCell: (td) => td.classList.add("align-middle"),
        },
        {
          data: "comment",
          createdCell: (td) => td.classList.add("align-middle"),
        },
      ],
      columnDefs: [
        { width: "200px", targets: 0 },
        { width: "200px", targets: 1 },
        { width: "150px", targets: 2 },
      ],
      responsive: true,
      autoWidth: false,
      order: [],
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
          previous: "&lt;",
        },
      },
    });
  })
  .catch((error) => {
    console.error("Error obteniendo auditorías:", error);
  });
