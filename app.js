const apiUrl =
  window.MZNET_FORM_API_URL || "http://localhost:8787/forms/mznet/leads";
const demoMode = new URLSearchParams(window.location.search).get("demo") === "1";

const questions = [
  {
    id: "name",
    title: "Nome completo",
    type: "text",
    required: true,
    placeholder: "Digite sua resposta aqui...",
  },
  {
    id: "whatsapp",
    title: "WhatsApp",
    description:
      "Usaremos seu WhatsApp para avisar caso você ganhe o PS5 e para enviar benefícios da MZNET.",
    type: "tel",
    required: true,
    placeholder: "(34) 99999-9999",
  },
  {
    id: "neighborhood",
    title: "Bairro onde mora",
    description: "Isso é essencial para saber se a MZNET atende a região.",
    type: "text",
    required: true,
    placeholder: "Digite sua resposta aqui...",
  },
  {
    id: "provider",
    title: "Qual internet você usa hoje?",
    type: "choice",
    required: true,
    choices: [
      "Mznet",
      "Algar",
      "Vivo",
      "Claro",
      "Outra",
      "Não sei / não lembro",
      "Não tenho internet em casa",
    ],
  },
  {
    id: "providerOther",
    title: "Qual?",
    type: "text",
    required: true,
    placeholder: "Digite sua resposta aqui...",
    show: (answers) => answers.provider === "Outra",
  },
  {
    id: "satisfaction",
    title: "Você está satisfeito com sua internet hoje?",
    type: "choice",
    required: true,
    choices: [
      "Sim, estou satisfeito",
      "Mais ou menos",
      "Não, tenho problemas com frequência",
      "Quero trocar de internet",
    ],
  },
  {
    id: "problem",
    title: "Qual é o maior problema da sua internet hoje?",
    type: "choice",
    required: true,
    choices: [
      "Cai muito",
      "Fica lenta",
      "Wi-Fi não pega bem na casa toda",
      "Atendimento ruim",
      "Preço alto",
      "A fatura vem diferente do combinado",
      "Demoram para resolver problemas",
      "Outro",
    ],
    show: (answers) =>
      ["Mais ou menos", "Não, tenho problemas com frequência", "Quero trocar de internet"].includes(
        answers.satisfaction,
      ),
  },
  {
    id: "offer",
    title: "Você gostaria de receber uma oferta especial da Mznet hoje?",
    type: "choice",
    required: true,
    choices: [
      "Sim, quero receber",
      "Talvez, pode me chamar",
      "Não, só quero participar do sorteio",
    ],
  },
  {
    id: "contactTime",
    title: "Qual o melhor horário para nosso time te chamar?",
    type: "choice",
    required: true,
    choices: ["Manhã", "Tarde", "Noite", "Pode chamar a qualquer momento"],
    show: (answers) =>
      ["Sim, quero receber", "Talvez, pode me chamar"].includes(answers.offer),
  },
];

const state = {
  step: 0,
  answers: {},
  submitting: false,
};

const form = document.querySelector("#leadForm");
const host = document.querySelector("#stepHost");
const done = document.querySelector("#doneScreen");
const progress = document.querySelector("#progressBar");
const stepMeta = document.querySelector(".step-meta");
const error = document.querySelector("#errorMessage");
const nextButton = document.querySelector("#nextButton");

render();

form.addEventListener("submit", (event) => {
  event.preventDefault();
  void next();
});

function visibleQuestions() {
  return questions.filter((question) => !question.show || question.show(state.answers));
}

function currentQuestion() {
  const visible = visibleQuestions();
  return visible[Math.min(state.step, visible.length - 1)];
}

function render() {
  const visible = visibleQuestions();
  const question = currentQuestion();
  state.step = Math.min(state.step, visible.length - 1);
  error.textContent = "";
  progress.style.width = `${((state.step + 1) / visible.length) * 100}%`;

  form.classList.toggle("has-choices", question.type === "choice");

  const hasBack = state.step > 0;
  stepMeta.innerHTML = hasBack
    ? `<button class="back-btn" type="button" id="backButton">← Voltar</button><span class="step-number">${state.step + 1}.</span>`
    : `<span class="step-number">${state.step + 1}.</span>`;
  if (hasBack) {
    document.querySelector("#backButton").addEventListener("click", () => {
      state.step -= 1;
      render();
    });
  }

  const required = question.required ? '<span class="required">*</span>' : "";
  host.innerHTML = `
    <h1>${escapeHtml(question.title)}${required}</h1>
    ${question.description ? `<p class="description">${escapeHtml(question.description)}</p>` : ""}
    ${renderField(question)}
  `;

  if (question.type === "choice") {
    host.querySelectorAll(".choice").forEach((button) => {
      button.addEventListener("click", () => {
        state.answers[question.id] = button.dataset.value;
        render();
      });
    });
  } else {
    const input = host.querySelector("input");
    if (question.id === "whatsapp") {
      input.inputMode = "tel";
      input.autocomplete = "tel";
      input.maxLength = 20;
    }
    input.focus();
    input.addEventListener("input", () => {
      if (question.id === "whatsapp") {
        const masked = formatPhoneMask(input.value);
        input.value = masked;
        state.answers[question.id] = masked;
        return;
      }

      state.answers[question.id] = input.value;
    });
  }
}

function renderField(question) {
  const value = state.answers[question.id] || "";
  if (question.type === "choice") {
    return `
      <div class="choices" role="radiogroup" aria-label="${escapeHtml(question.title)}">
        ${question.choices
          .map((choice, index) => {
            const selected = value === choice ? " is-selected" : "";
            return `
              <button class="choice${selected}" type="button" data-value="${escapeHtml(choice)}">
                <span class="choice__key">${String.fromCharCode(65 + index)}</span>
                <span>${escapeHtml(choice)}</span>
              </button>
            `;
          })
          .join("")}
      </div>
    `;
  }

  return `
    <input
      class="text-field"
      type="${question.type}"
      value="${escapeHtml(value)}"
      placeholder="${escapeHtml(question.placeholder || "")}"
      autocomplete="off"
    />
  `;
}

async function next() {
  if (state.submitting) return;
  const question = currentQuestion();
  const value = state.answers[question.id];

  if (question.required && !String(value || "").trim()) {
    error.textContent = "Esta pergunta é obrigatória";
    return;
  }

  const visible = visibleQuestions();
  if (state.step < visible.length - 1) {
    state.step += 1;
    render();
    return;
  }

  await submit();
}

async function submit() {
  state.submitting = true;
  nextButton.disabled = true;
  nextButton.textContent = "Enviando";
  error.textContent = "";

  try {
    if (demoMode) {
      await new Promise((resolve) => setTimeout(resolve, 350));
      showDone();
      return;
    }

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...state.answers,
        website: form.elements.website.value,
      }),
    });

    if (!response.ok) {
      throw new Error("submit_failed");
    }

    showDone();
  } catch {
    error.textContent = "Não foi possível enviar agora. Tente novamente.";
    nextButton.disabled = false;
    nextButton.textContent = "OK";
    state.submitting = false;
  }
}

function showDone() {
  form.hidden = true;
  done.hidden = false;
  progress.style.width = "100%";
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatPhoneMask(value) {
  const digits = String(value).replace(/\D/g, "").slice(0, 13);

  if (!digits) return "";

  const startsWithCountryCode = digits.startsWith("55");
  const national = startsWithCountryCode ? digits.slice(2) : digits;

  if (!national) return startsWithCountryCode ? "+55" : "";

  const area = national.slice(0, 2);
  const prefix = national.slice(2, national.length > 10 ? 7 : 6);
  const suffix = national.slice(national.length > 10 ? 7 : 6);

  if (startsWithCountryCode) {
    return `+55 (${area}${area.length < 2 ? "" : `) ${prefix}${suffix ? "-" + suffix : ""}`}`;
  }

  return `(${area}${area.length < 2 ? "" : `) ${prefix}${suffix ? "-" + suffix : ""}`}`;
}
