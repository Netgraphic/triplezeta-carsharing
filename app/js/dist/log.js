"use strict";

// Initialize datatable
new DataTable("#log", {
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
      previous: "&lt;"
    }
  }
});
//# sourceMappingURL=log.js.map