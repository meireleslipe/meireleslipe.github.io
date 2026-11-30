/* Transforma o conteúdo do index.md (seções "## ...") no layout de consultor.
   O index.md continua sendo a fonte dos dados: a tarefa automática dos cursos
   só edita o Markdown, e este script dá a forma visual. Sem JS, o conteúdo
   aparece como texto simples, sem perder nada. */
(function () {
  var raiz = document.getElementById("conteudo");
  if (!raiz) return;

  var MAPA = [
    { chave: "sobre", id: "sobre", kicker: "Quem sou" },
    { chave: "areas de atuacao", id: "competencias", kicker: "Competências", titulo: "Áreas de atuação" },
    { chave: "stack tecnica", id: "stack", kicker: "Ferramentas" },
    { chave: "experiencia tecnica", id: "experiencia", kicker: "Como atuo" },
    { chave: "cursos e certificacoes", id: "cursos", kicker: "Formação contínua" },
    { chave: "foco profissional", id: "foco", kicker: "Para onde estou indo" },
    { chave: "contato", id: "contato-md" }
  ];

  function norm(t) {
    return (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  // 1) Quebra o conteúdo em blocos por <h2>
  var blocos = [], atual = null;
  Array.prototype.slice.call(raiz.childNodes).forEach(function (n) {
    if (n.nodeType === 1 && n.tagName === "H2") {
      atual = { titulo: n.textContent.trim(), nos: [] };
      blocos.push(atual);
    } else if (atual && !(n.nodeType === 1 && n.tagName === "HR")) {
      atual.nos.push(n);
    }
  });

  function grupoPorH3(nos) {
    var grupos = [], g = { titulo: null, nos: [] };
    nos.forEach(function (n) {
      if (n.nodeType === 1 && n.tagName === "H3") {
        if (g.titulo || g.nos.some(function (x) { return x.nodeType === 1; })) grupos.push(g);
        g = { titulo: n.textContent.trim(), nos: [] };
      } else g.nos.push(n);
    });
    grupos.push(g);
    return grupos.filter(function (x) { return x.titulo || x.nos.some(function (y) { return y.nodeType === 1; }); });
  }
  function anexar(dest, nos) { nos.forEach(function (n) { dest.appendChild(n); }); }

  // 2) Renderizadores por seção
  var R = {
    sobre: function (b, corpo) {
      var box = el("div", "sobre");
      anexar(box, b.nos);
      corpo.appendChild(box);
    },
    competencias: function (b, corpo) {
      var grade = el("div", "cards");
      grupoPorH3(b.nos).forEach(function (g) {
        var c = el("article", "card");
        if (g.titulo) c.appendChild(el("h3", null, g.titulo));
        anexar(c, g.nos);
        grade.appendChild(c);
      });
      corpo.appendChild(grade);
    },
    stack: function (b, corpo) {
      var tab = null;
      b.nos.forEach(function (n) { if (n.nodeType === 1 && n.querySelector && (n.tagName === "TABLE" ? n : n.querySelector("table"))) tab = n.tagName === "TABLE" ? n : n.querySelector("table"); });
      if (!tab) { anexar(corpo, b.nos); return; }
      var lista = el("div", "stack");
      Array.prototype.forEach.call(tab.querySelectorAll("tbody tr"), function (tr) {
        var td = tr.querySelectorAll("td");
        if (td.length < 2) return;
        var linha = el("div", "stack-linha");
        linha.appendChild(el("div", "stack-area", td[0].textContent.trim()));
        var chips = el("div", "chips");
        td[1].textContent.split(/[·•]/).forEach(function (t) {
          t = t.trim(); if (t) chips.appendChild(el("span", "chip", t));
        });
        linha.appendChild(chips);
        lista.appendChild(linha);
      });
      corpo.appendChild(lista);
    },
    experiencia: function (b, corpo) {
      var grade = el("div", "exp");
      grupoPorH3(b.nos).forEach(function (g, i) {
        var c = el("article", "exp-item");
        c.appendChild(el("span", "exp-n", String(i + 1).padStart(2, "0")));
        var t = el("div");
        if (g.titulo) t.appendChild(el("h3", null, g.titulo));
        anexar(t, g.nos);
        c.appendChild(t);
        grade.appendChild(c);
      });
      corpo.appendChild(grade);
    },
    cursos: function (b, corpo) {
      var grupos = grupoPorH3(b.nos), nCursos = 0;
      var wrap = el("div", "formacao");
      grupos.forEach(function (g) {
        var tit = norm(g.titulo);
        if (tit.indexOf("certifica") === 0) {
          g.nos.forEach(function (n) {
            if (n.nodeType !== 1 || n.tagName !== "P") return;
            var s = n.querySelector("strong");
            var resto = n.textContent.replace(s ? s.textContent : "", "").trim();
            var c = el("div", "cert");
            c.appendChild(el("div", "cert-selo", "SAP<br>Certified"));
            var t = el("div");
            t.appendChild(el("b", null, s ? s.innerHTML : n.innerHTML));
            t.appendChild(el("span", null, resto));
            c.appendChild(t);
            wrap.appendChild(c);
          });
        } else {
          var ul = null;
          g.nos.forEach(function (n) { if (n.nodeType === 1 && n.tagName === "UL") ul = n; });
          if (!ul) { var d = el("div"); anexar(d, g.nos); wrap.appendChild(d); return; }
          var lista = el("ol", "timeline");
          Array.prototype.forEach.call(ul.children, function (li) {
            var s = li.querySelector("strong");
            var resto = li.textContent.replace(s ? s.textContent : "", "").trim();
            var partes = resto.split("·").map(function (x) { return x.trim(); });
            var item = el("li");
            item.appendChild(el("span", "tl-data", (partes[1] || "").replace(/^emitid[oa] em\s*/i, "")));
            var t = el("div");
            t.appendChild(el("b", null, s ? s.innerHTML : li.innerHTML));
            t.appendChild(el("span", null, partes[0] || ""));
            item.appendChild(t);
            lista.appendChild(item);
            nCursos++;
          });
          var h = el("h3", "tl-titulo", g.titulo || "Cursos");
          wrap.appendChild(h);
          wrap.appendChild(lista);
        }
      });
      corpo.appendChild(wrap);
      var nc = document.getElementById("n-cursos");
      if (nc) nc.textContent = nCursos;
    },
    foco: function (b, corpo) {
      var chips = el("div", "chips chips-grandes");
      b.nos.forEach(function (n) {
        if (n.nodeType === 1 && n.tagName === "UL") {
          Array.prototype.forEach.call(n.children, function (li) { chips.appendChild(el("span", "chip", li.innerHTML)); });
        }
      });
      corpo.appendChild(chips);
    }
  };

  // 3) Monta as seções e coloca cada uma no lugar
  var secoes = {};
  blocos.forEach(function (b, i) {
    var m = MAPA.filter(function (x) { return norm(b.titulo) === x.chave; })[0];
    var id = m ? m.id : "secao-" + i;
    if (id === "contato-md") return; // o layout já tem o bloco de contato
    var s = el("section", "secao" + (i % 2 ? " secao-alt" : ""));
    s.id = id;
    var dentro = el("div", "secao-in");
    if (m && m.kicker) dentro.appendChild(el("p", "kicker", m.kicker));
    dentro.appendChild(el("h2", null, (m && m.titulo) || b.titulo));
    (R[id] || function (bb, c) { anexar(c, bb.nos); })(b, dentro);
    s.appendChild(dentro);
    secoes[id] = s;
  });

  var servicos = document.getElementById("servicos");
  var projetos = document.getElementById("projetos");
  if (secoes.sobre && servicos) servicos.parentNode.insertBefore(secoes.sobre, servicos);
  var depois = projetos;
  ["experiencia", "competencias", "stack", "cursos", "foco"].forEach(function (id) {
    if (!secoes[id]) return;
    depois.parentNode.insertBefore(secoes[id], depois.nextSibling);
    depois = secoes[id];
  });
  // seções novas que a automação criar no futuro entram antes do contato
  Object.keys(secoes).forEach(function (id) {
    if (!secoes[id].parentNode || secoes[id].parentNode === raiz) depois.parentNode.insertBefore(secoes[id], depois.nextSibling), depois = secoes[id];
  });

  // alterna o fundo das seções na ordem final
  var todas = document.querySelectorAll("main > .secao");
  Array.prototype.forEach.call(todas, function (s, i) { s.classList.toggle("secao-alt", i % 2 === 1); });

  raiz.remove();
  document.documentElement.classList.add("js-pronto");
})();
