"use strict";

/* =========================================================
   My Budget – script.js (commun aux 8 pages)
   Les données sont enregistrées dans le LocalStorage du navigateur.
   ========================================================= */

/* ===== 1. Stockage ===== */
const CLES = {
  utilisateurs: "mb_utilisateurs",
  transactions: "mb_transactions",
  categories: "mb_categories",
  session: "mb_session"
};

const PAGES_PUBLIQUES = ["login.html", "register.html"];
const PAGES_ADMIN = ["admin.html", "admin-utilisateur.html", "admin-categorie.html"];

function lire(cle, defaut) {
  try {
    const valeur = localStorage.getItem(cle);
    return valeur ? JSON.parse(valeur) : defaut;
  } catch (e) {
    return defaut;
  }
}

function ecrire(cle, valeur) {
  localStorage.setItem(cle, JSON.stringify(valeur));
}

/* Crée l'administrateur et les catégories au premier lancement */
function initialiser() {
  if (!lire(CLES.utilisateurs, null)) {
    ecrire(CLES.utilisateurs, [
      { id: 1, nom: "admin", mdp: "admin123", role: "admin", actif: true }
    ]);
  }
  if (!lire(CLES.categories, null)) {
    ecrire(CLES.categories, ["Salaire", "Alimentation", "Transport", "Logement", "Loisirs", "Santé", "Autre"]);
  }
  if (!lire(CLES.transactions, null)) {
    ecrire(CLES.transactions, []);
  }
}

/* ===== 2. Outils ===== */
function $(id) {
  return document.getElementById(id);
}

function echapper(texte) {
  const remplacements = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(texte).replace(/[&<>"']/g, function (c) { return remplacements[c]; });
}

function formaterMontant(n) {
  return n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " DT";
}

function formaterDate(iso) {
  const parties = iso.split("-");
  return parties[2] + "/" + parties[1] + "/" + parties[0];
}

function aujourdhui() {
  const d = new Date();
  const mois = String(d.getMonth() + 1).padStart(2, "0");
  const jour = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + mois + "-" + jour;
}

function afficherMessage(element, texte, type) {
  element.textContent = texte;
  element.className = "alert " + (type === "ok" ? "alert-ok" : "alert-error");
  element.hidden = false;
}

function prochainId(liste) {
  return liste.reduce(function (max, x) { return Math.max(max, x.id); }, 0) + 1;
}

function trierRecentes(liste) {
  return liste.slice().sort(function (a, b) {
    return b.date.localeCompare(a.date) || b.id - a.id;
  });
}

function calculerTotaux(liste) {
  let revenus = 0;
  let depenses = 0;
  liste.forEach(function (t) {
    if (t.type === "revenu") revenus += t.montant;
    else depenses += t.montant;
  });
  return { revenus: revenus, depenses: depenses, solde: revenus - depenses };
}

function ligneTransaction(t, avecActions) {
  const revenu = t.type === "revenu";
  const signe = revenu ? "+ " : "− ";
  let html = "<tr>" +
    "<td>" + formaterDate(t.date) + "</td>" +
    "<td>" + echapper(t.description) + "</td>" +
    '<td><span class="tag">' + echapper(t.categorie) + "</span></td>" +
    '<td class="num ' + (revenu ? "pos" : "neg") + '">' + signe + formaterMontant(t.montant) + "</td>";
  if (avecActions) {
    html += '<td><div class="actions">' +
      '<a class="btn btn-light btn-small" href="ajouter.html?id=' + t.id + '">Modifier</a>' +
      '<button type="button" class="btn btn-danger btn-small" data-supprimer="' + t.id + '">Supprimer</button>' +
      "</div></td>";
  }
  return html + "</tr>";
}

/* Remplit un tableau, ou affiche le message "vide" s'il n'y a rien */
function afficherListe(tbody, videElement, html, nombre) {
  const conteneur = tbody.closest(".table-wrap");
  tbody.innerHTML = html;
  videElement.hidden = nombre > 0;
  conteneur.hidden = nombre === 0;
}

/* ===== 3. Session ===== */
function utilisateurCourant() {
  const id = lire(CLES.session, null);
  if (id === null) return null;
  const trouve = lire(CLES.utilisateurs, []).find(function (u) { return u.id === id && u.actif; });
  return trouve || null;
}

function deconnecter() {
  localStorage.removeItem(CLES.session);
  location.href = "login.html";
}

function pageAccueil(user) {
  return user.role === "admin" ? "admin.html" : "index.html";
}

/* ===== 4. Connexion et inscription ===== */
function initConnexion() {
  const message = $("message");
  if (new URLSearchParams(location.search).get("inscrit")) {
    afficherMessage(message, "Compte créé. Vous pouvez vous connecter.", "ok");
  }

  $("form-connexion").addEventListener("submit", function (e) {
    e.preventDefault();
    const nom = $("nom").value.trim().toLowerCase();
    const mdp = $("mdp").value;
    const user = lire(CLES.utilisateurs, []).find(function (u) {
      return u.nom.toLowerCase() === nom && u.mdp === mdp;
    });

    if (!user) {
      afficherMessage(message, "Nom d'utilisateur ou mot de passe incorrect.", "error");
      return;
    }
    if (!user.actif) {
      afficherMessage(message, "Ce compte est bloqué. Contactez l'administrateur.", "error");
      return;
    }
    ecrire(CLES.session, user.id);
    location.href = pageAccueil(user);
  });
}

function initInscription() {
  const message = $("message");

  $("form-inscription").addEventListener("submit", function (e) {
    e.preventDefault();
    const nom = $("nom").value.trim();
    const mdp = $("mdp").value;
    const mdp2 = $("mdp2").value;
    const utilisateurs = lire(CLES.utilisateurs, []);

    if (nom.length < 3) {
      afficherMessage(message, "Le nom doit contenir au moins 3 caractères.", "error");
      return;
    }
    if (mdp.length < 6) {
      afficherMessage(message, "Le mot de passe doit contenir au moins 6 caractères.", "error");
      return;
    }
    if (mdp !== mdp2) {
      afficherMessage(message, "Les deux mots de passe sont différents.", "error");
      return;
    }
    if (utilisateurs.some(function (u) { return u.nom.toLowerCase() === nom.toLowerCase(); })) {
      afficherMessage(message, "Ce nom d'utilisateur est déjà pris.", "error");
      return;
    }

    utilisateurs.push({ id: prochainId(utilisateurs), nom: nom, mdp: mdp, role: "user", actif: true });
    ecrire(CLES.utilisateurs, utilisateurs);
    location.href = "login.html?inscrit=1";
  });
}

/* ===== 5. Pages utilisateur ===== */
function initTableauDeBord(user) {
  const mesTransactions = lire(CLES.transactions, []).filter(function (t) { return t.userId === user.id; });
  const totaux = calculerTotaux(mesTransactions);

  $("solde").textContent = formaterMontant(totaux.solde);
  $("solde").className = "balance-amount " + (totaux.solde < 0 ? "neg" : "pos");
  $("total-revenus").textContent = formaterMontant(totaux.revenus);
  $("total-depenses").textContent = formaterMontant(totaux.depenses);

  const recentes = trierRecentes(mesTransactions).slice(0, 5);
  afficherListe(
    $("liste-recentes"),
    $("vide"),
    recentes.map(function (t) { return ligneTransaction(t, false); }).join(""),
    recentes.length
  );
}

function initTransactions(user) {
  const tbody = $("liste");
  const vide = $("vide");
  const filtreType = $("filtre-type");
  const filtreCategorie = $("filtre-categorie");

  lire(CLES.categories, []).forEach(function (c) {
    filtreCategorie.add(new Option(c, c));
  });

  function afficher() {
    let liste = lire(CLES.transactions, []).filter(function (t) { return t.userId === user.id; });
    if (filtreType.value !== "tous") {
      liste = liste.filter(function (t) { return t.type === filtreType.value; });
    }
    if (filtreCategorie.value !== "toutes") {
      liste = liste.filter(function (t) { return t.categorie === filtreCategorie.value; });
    }
    liste = trierRecentes(liste);
    afficherListe(tbody, vide, liste.map(function (t) { return ligneTransaction(t, true); }).join(""), liste.length);
  }

  filtreType.addEventListener("change", afficher);
  filtreCategorie.addEventListener("change", afficher);
  $("btn-reinitialiser").addEventListener("click", function () {
    filtreType.value = "tous";
    filtreCategorie.value = "toutes";
    afficher();
  });

  tbody.addEventListener("click", function (e) {
    const bouton = e.target.closest("[data-supprimer]");
    if (!bouton) return;
    if (!confirm("Supprimer cette transaction ?")) return;
    const id = Number(bouton.dataset.supprimer);
    const reste = lire(CLES.transactions, []).filter(function (t) {
      return !(t.id === id && t.userId === user.id);
    });
    ecrire(CLES.transactions, reste);
    afficher();
  });

  afficher();
}

function initFormulaireTransaction(user) {
  const message = $("message");
  const select = $("categorie");
  const parametre = new URLSearchParams(location.search).get("id");
  const idEdition = parametre ? Number(parametre) : null;
  const categories = lire(CLES.categories, []);

  select.innerHTML = "";
  categories.forEach(function (c) { select.add(new Option(c, c)); });
  $("date").value = aujourdhui();

  let existante = null;
  if (idEdition !== null) {
    existante = lire(CLES.transactions, []).find(function (t) {
      return t.id === idEdition && t.userId === user.id;
    });
    if (!existante) {
      location.replace("transactions.html");
      return;
    }
    if (categories.indexOf(existante.categorie) === -1) {
      select.add(new Option(existante.categorie, existante.categorie));
    }
    $("type").value = existante.type;
    $("montant").value = existante.montant;
    $("description").value = existante.description;
    $("date").value = existante.date;
    select.value = existante.categorie;
    $("titre-formulaire").textContent = "Modifier la transaction";
    $("btn-enregistrer").textContent = "Enregistrer";
  }

  $("form-transaction").addEventListener("submit", function (e) {
    e.preventDefault();
    const montant = Math.round(parseFloat($("montant").value) * 100) / 100;
    const description = $("description").value.trim();

    if (!(montant > 0)) {
      afficherMessage(message, "Le montant doit être supérieur à 0.", "error");
      return;
    }
    if (description === "") {
      afficherMessage(message, "La description est obligatoire.", "error");
      return;
    }

    const toutes = lire(CLES.transactions, []);
    const donnees = {
      type: $("type").value,
      montant: montant,
      description: description,
      date: $("date").value,
      categorie: select.value
    };

    if (existante) {
      const cible = toutes.find(function (t) { return t.id === existante.id; });
      Object.assign(cible, donnees);
    } else {
      toutes.push(Object.assign({ id: prochainId(toutes), userId: user.id }, donnees));
    }
    ecrire(CLES.transactions, toutes);
    location.href = "transactions.html";
  });
}

/* ===== 6. Pages administrateur ===== */
function initAdminTableauDeBord() {
  const utilisateurs = lire(CLES.utilisateurs, []).filter(function (u) { return u.role === "user"; });
  $("stat-utilisateurs").textContent = utilisateurs.length;
  $("stat-transactions").textContent = lire(CLES.transactions, []).length;
  $("stat-categories").textContent = lire(CLES.categories, []).length;
}

function initAdminUtilisateurs() {
  const tbody = $("liste-utilisateurs");
  const vide = $("vide");

  function afficher() {
    const utilisateurs = lire(CLES.utilisateurs, []).filter(function (u) { return u.role === "user"; });
    const transactions = lire(CLES.transactions, []);

    const html = utilisateurs.map(function (u) {
      const nb = transactions.filter(function (t) { return t.userId === u.id; }).length;
      return "<tr>" +
        "<td>" + echapper(u.nom) + "</td>" +
        '<td class="' + (u.actif ? "pos" : "neg") + '">' + (u.actif ? "Actif" : "Bloqué") + "</td>" +
        '<td class="num">' + nb + "</td>" +
        '<td><div class="actions">' +
        '<button type="button" class="btn btn-light btn-small" data-basculer="' + u.id + '">' + (u.actif ? "Bloquer" : "Débloquer") + "</button>" +
        '<button type="button" class="btn btn-danger btn-small" data-supprimer="' + u.id + '">Supprimer</button>' +
        "</div></td></tr>";
    }).join("");

    afficherListe(tbody, vide, html, utilisateurs.length);
  }

  tbody.addEventListener("click", function (e) {
    const boutonBasculer = e.target.closest("[data-basculer]");
    const boutonSupprimer = e.target.closest("[data-supprimer]");

    if (boutonBasculer) {
      const id = Number(boutonBasculer.dataset.basculer);
      const utilisateurs = lire(CLES.utilisateurs, []);
      const cible = utilisateurs.find(function (u) { return u.id === id && u.role === "user"; });
      if (cible) {
        cible.actif = !cible.actif;
        ecrire(CLES.utilisateurs, utilisateurs);
      }
      afficher();
    }

    if (boutonSupprimer) {
      if (!confirm("Supprimer ce compte et toutes ses transactions ?")) return;
      const id = Number(boutonSupprimer.dataset.supprimer);
      ecrire(CLES.utilisateurs, lire(CLES.utilisateurs, []).filter(function (u) {
        return !(u.id === id && u.role === "user");
      }));
      ecrire(CLES.transactions, lire(CLES.transactions, []).filter(function (t) { return t.userId !== id; }));
      afficher();
    }
  });

  afficher();
}

function initAdminCategories() {
  const tbody = $("liste-categories");
  const message = $("message");

  function afficher() {
    const html = lire(CLES.categories, []).map(function (c) {
      return "<tr><td>" + echapper(c) + "</td>" +
        '<td><div class="actions">' +
        '<button type="button" class="btn btn-danger btn-small" data-categorie="' + echapper(c) + '">Supprimer</button>' +
        "</div></td></tr>";
    }).join("");
    tbody.innerHTML = html;
  }

  $("form-categorie").addEventListener("submit", function (e) {
    e.preventDefault();
    const nom = $("nom-categorie").value.trim();
    const categories = lire(CLES.categories, []);

    if (nom === "" || categories.some(function (c) { return c.toLowerCase() === nom.toLowerCase(); })) {
      afficherMessage(message, "Cette catégorie existe déjà ou son nom est vide.", "error");
      return;
    }
    categories.push(nom);
    ecrire(CLES.categories, categories);
    message.hidden = true;
    $("nom-categorie").value = "";
    afficher();
  });

  tbody.addEventListener("click", function (e) {
    const bouton = e.target.closest("[data-categorie]");
    if (!bouton) return;
    const nom = bouton.dataset.categorie;

    const utilisee = lire(CLES.transactions, []).some(function (t) { return t.categorie === nom; });
    if (utilisee) {
      afficherMessage(message, "Cette catégorie est utilisée par des transactions : elle ne peut pas être supprimée.", "error");
      return;
    }
    if (!confirm("Supprimer cette catégorie ?")) return;
    ecrire(CLES.categories, lire(CLES.categories, []).filter(function (c) { return c !== nom; }));
    message.hidden = true;
    afficher();
  });

  afficher();
}

/* ===== 7. Démarrage : protection des pages puis initialisation ===== */
function demarrer() {
  initialiser();

  const page = location.pathname.split("/").pop() || "index.html";
  const publique = PAGES_PUBLIQUES.indexOf(page) !== -1;
  const pageAdmin = PAGES_ADMIN.indexOf(page) !== -1;
  const user = utilisateurCourant();

  if (publique) {
    if (user) { location.replace(pageAccueil(user)); return; }
  } else {
    if (!user) { location.replace("login.html"); return; }
    if (pageAdmin && user.role !== "admin") { location.replace("index.html"); return; }
    if (!pageAdmin && user.role === "admin") { location.replace("admin.html"); return; }
  }

  if (user) {
    if ($("nom-utilisateur")) $("nom-utilisateur").textContent = user.nom;
    if ($("btn-deconnexion")) $("btn-deconnexion").addEventListener("click", deconnecter);
  }

  if ($("form-connexion")) initConnexion();
  if ($("form-inscription")) initInscription();
  if ($("liste-recentes")) initTableauDeBord(user);
  if ($("liste")) initTransactions(user);
  if ($("form-transaction")) initFormulaireTransaction(user);
  if ($("stat-utilisateurs")) initAdminTableauDeBord();
  if ($("liste-utilisateurs")) initAdminUtilisateurs();
  if ($("form-categorie")) initAdminCategories();
}

demarrer();