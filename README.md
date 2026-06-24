# MZNET Form

Formulario proprio baseado no fluxo do Typeform original.

Abra `index.html` no navegador ou sirva esta pasta como site estatico.

Por padrao ele envia para:

```txt
http://localhost:8787/forms/mznet/leads
```

Para testar a experiencia completa sem backend, abra:

```txt
http://localhost:4173/?demo=1
```

Para mudar sem recompilar, defina antes de carregar `app.js`:

```html
<script>
  window.MZNET_FORM_API_URL = "https://api.seudominio.com/forms/mznet/leads";
</script>
```
