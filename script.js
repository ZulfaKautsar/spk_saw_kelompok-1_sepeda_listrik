window.addEventListener('DOMContentLoaded', function() {
    if (typeof templateData !== 'undefined') {
        renderTable(templateData.map(row => [...row]));
    }
});
