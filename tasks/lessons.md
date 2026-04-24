# Lessons Learned

- 2026-04-23: Ne pas conserver une step de configuration UI si aucun champ expose n'a de mapping backend reel. Regle anti-recurrence: avant d'ajouter ou de garder un ecran de parametres, prouver le trajet complet `frontend -> API -> service/worker -> comportement effectif`.
