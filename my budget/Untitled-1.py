
ventes = {
    "PC": [2000, 2500, 1800, 2200],
    "Souis": [1000, 1200, 900, 1100],
    
    "Clavier": [1500, 1800, 1600, 1400],
    "Écran": [3000, 2800, 3200, 2900]
}

totaux = {}
moyennes = {}

# 1 et 2 : calculer le total et la moyenne
for produit, liste in ventes.items():
    total = sum(liste)
    moyenne = total / 4

    totaux[produit] = total
    moyennes[produit] = moyenne

print("Totaux :", totaux)
print("Moyennes :", moyennes)

# 3 : produit ayant le total le plus élevé
print("Total maximum :", max(totaux, key=totaux.get))

# 4 : produit ayant le total le plus faible
print("Total minimum :", min(totaux, key=totaux.get))

# 5 : nouveau dictionnaire des totaux
print("Dictionnaire des totaux :", totaux)

# 6 : produits dont le total dépasse 7000
for produit, total in totaux.items():
    if total > 7000:
        print(produit, total)

# 7 : semaine ayant le chiffre d'affaires global le plus élevé
totaux_semaines = []

for i in range(4):
    total_semaine = 0
    for liste in ventes.values():
        total_semaine += liste[i]
    totaux_semaines.append(total_semaine)

semaine_max = totaux_semaines.index(max(totaux_semaines)) + 1

print("Totaux des semaines :", totaux_semaines)
print("Semaine la plus rentable :", semaine_max)
