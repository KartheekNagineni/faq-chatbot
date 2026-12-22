const $ = (id) => document.getElementById(id);
const formatDate = (seconds) => new Date(seconds * 1000).toLocaleDateString();

function fillList(list, rows, emptyText) {
  list.replaceChildren(
    ...rows.map(([title, detail]) => {
      const item = document.createElement("li");
      const heading = document.createElement("b");
      const note = document.createElement("span");
      heading.textContent = title;
      note.textContent = detail;
      item.append(heading, note);
      return item;
    })
  );
  if (!rows.length) list.textContent = emptyText;
}

async function showInsights(password) {
  const res = await fetch(API_BASE + "/api/insights", {
    headers: { Authorization: "Bearer " + password },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail);

  for (const key of ["questions", "unanswered", "helpful", "unhelpful"]) {
    $(key).textContent = data[key].toLocaleString();
  }
  fillList(
    $("missing"),
    data.missing_faqs.map((m) => [
      m.question,
      `Asked ${m.count === 1 ? "once" : m.count + " times"}, last on ${formatDate(m.last_asked)}`,
    ]),
    "Nothing yet."
  );
  fillList(
    $("disliked"),
    data.disliked_answers.map((d) => [d.question, `${d.answer} (${formatDate(d.asked)})`]),
    "Nothing yet."
  );
  $("report").hidden = false;
}

$("login").addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = event.target.querySelector("button");
  submit.disabled = true;
  $("problem").textContent = "";
  try {
    await showInsights($("password").value);
  } catch (err) {
    $("problem").textContent =
      err instanceof TypeError ? "Could not reach the server. Please try again in a minute." : err.message;
  } finally {
    submit.disabled = false;
  }
});
