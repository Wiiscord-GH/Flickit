-- Erste Anleitungen für Reparaturen, die mit dem Werkzeug der Stationen machbar sind.
-- Sie sind für alle gängigen Fahrräder geschrieben, darum muss z. B. das Laufrad nie
-- ausgebaut werden (das wäre bei Nabenschaltung oder E-Bike-Motor schwierig).
-- Verknüpft wird über die Titel, damit die Migration ohne feste ids auskommt.

insert into public.guides (title, materials) values
  ('Reifen aufpumpen', '{}'),
  ('Schlauch flicken', '{"Flickzeug (Flicken, Kleber, Schleifpapier)"}'),
  ('Kette wieder auflegen', '{"Tuch oder Handschuhe, die Kette ist ölig"}'),
  ('Sattel einstellen', '{}'),
  ('Pedal festziehen', '{}');

insert into public.guide_tools (guide_id, tool_id)
select guide.id, tool.id
from (values
  ('Reifen aufpumpen', 'Pumpe'),
  ('Schlauch flicken', 'Reifenheber'),
  ('Schlauch flicken', 'Pumpe'),
  ('Sattel einstellen', 'Inbus'),
  ('Pedal festziehen', 'Steuersatz-/Pedalschlüssel')
) as entry (guide_title, tool_name)
join public.guides guide on guide.title = entry.guide_title
join public.tools tool on tool.name = entry.tool_name;

insert into public.guide_steps (guide_id, position, title, body)
select guide.id, entry.position, entry.title, entry.body
from (values
  ('Reifen aufpumpen', 1, 'Ventilkappe abschrauben',
    'Dreh die kleine Kappe vom Ventil und steck sie ein, damit sie nicht verloren geht. Ist das Ventil dünn und hat oben ein kleines Rädchen, dreh das Rädchen ein paar Umdrehungen auf.'),
  ('Reifen aufpumpen', 2, 'Richtigen Druck nachsehen',
    'Auf der Seite des Reifens steht, wie viel Luft hinein darf, z. B. „3–5 bar“ oder „40–70 PSI“. Pump nie mehr als den höchsten Wert.'),
  ('Reifen aufpumpen', 3, 'Pumpe aufsetzen',
    'Drück den Pumpenkopf gerade und ganz auf das Ventil und klapp den Hebel am Pumpenkopf um, damit er festsitzt. Viele Pumpen haben zwei Öffnungen: die größere für dicke Ventile, die kleinere für dünne. Passt der Pumpenkopf gar nicht, hilft der Ventiladapter der Station.'),
  ('Reifen aufpumpen', 4, 'Pumpen',
    'Pump gleichmäßig, bis die Anzeige den richtigen Druck zeigt. Hat die Pumpe keine Anzeige: Der Reifen passt, wenn du ihn mit dem Daumen nur noch wenig eindrücken kannst.'),
  ('Reifen aufpumpen', 5, 'Pumpe abnehmen',
    'Klapp den Hebel zurück und zieh den Pumpenkopf gerade ab. Beim dünnen Ventil das Rädchen wieder zudrehen. Zum Schluss die Kappe aufschrauben.'),

  ('Schlauch flicken', 1, 'Fahrrad hinstellen',
    'Stell das Fahrrad auf Sattel und Lenker oder lehn es sicher an. Das Laufrad musst du nicht ausbauen, es bleibt die ganze Zeit am Fahrrad.'),
  ('Schlauch flicken', 2, 'Luft ganz ablassen',
    'Schraub die Ventilkappe ab und drück auf den Stift im Ventil, bis keine Luft mehr kommt. Beim dünnen Ventil vorher das Rädchen oben aufdrehen. Hat das Ventil unten an der Felge eine Mutter, schraub sie auch ab.'),
  ('Schlauch flicken', 3, 'Reifen abhebeln',
    'Drück den Reifen rundherum zur Mitte der Felge, dann wird er lockerer. Schieb einen Reifenheber gegenüber vom Ventil unter den Rand des Reifens, hebel den Rand über die Felge und häng den Heber an einer Speiche ein. Setz den zweiten Heber etwas daneben an und fahr damit rundherum, bis eine Seite des Reifens ganz außerhalb der Felge liegt.'),
  ('Schlauch flicken', 4, 'Schlauch herausziehen',
    'Zieh den Schlauch rundherum aus dem Reifen. Das Ventil kann in der Felge stecken bleiben.'),
  ('Schlauch flicken', 5, 'Loch finden',
    'Pump etwas Luft in den Schlauch und halt ihn nah an Gesicht oder Ohr: Wo Luft herauskommt, spürst oder hörst du es. Mit Wasser geht es leichter, dort steigen Bläschen auf. Halt den Finger auf das Loch, damit du es nicht wieder verlierst.'),
  ('Schlauch flicken', 6, 'Ursache im Reifen entfernen',
    'Die Ursache steckt meist im Reifen an derselben Stelle wie das Loch im Schlauch – der Abstand zum Ventil hilft beim Finden. Tast den Reifen dort vorsichtig innen und außen ab und entfern Glassplitter, Dornen oder kleine Drähte. Sonst ist der Schlauch gleich wieder kaputt.'),
  ('Schlauch flicken', 7, 'Flicken aufkleben',
    'Lass die Luft wieder ab. Schleif die Stelle um das Loch mit dem Schleifpapier rau, etwas größer als der Flicken. Streich dünn Kleber darauf und warte, bis er nicht mehr glänzt (etwa 3–5 Minuten). Zieh die Schutzfolie vom Flicken ab, leg ihn mittig auf das Loch und drück ihn eine Minute lang fest an. Bei selbstklebenden Flicken fällt der Kleber weg.'),
  ('Schlauch flicken', 8, 'Schlauch wieder einlegen',
    'Pump ganz wenig Luft in den Schlauch, damit er rund wird. Leg ihn rundherum in den Reifen, ohne dass er sich verdreht.'),
  ('Schlauch flicken', 9, 'Reifen aufziehen',
    'Drück den Rand des Reifens mit beiden Daumen zurück in die Felge. Fang beim Ventil an und arbeite dich auf beiden Seiten gleichzeitig vor. Das letzte Stück ist am schwersten: Drück den Reifen rundherum noch einmal zur Mitte der Felge, dann geht es leichter. Nimm den Reifenheber nur, wenn es gar nicht anders geht, und klemm dabei den Schlauch nicht ein.'),
  ('Schlauch flicken', 10, 'Aufpumpen und prüfen',
    'Schau rundherum nach, dass der Schlauch nirgends zwischen Reifen und Felge herausschaut. Dann aufpumpen wie in der Anleitung „Reifen aufpumpen“, die Mutter am Ventil wieder festschrauben und die Kappe aufsetzen.'),

  ('Kette wieder auflegen', 1, 'Fahrrad hinstellen',
    'Stell das Fahrrad auf Sattel und Lenker, dann kannst du die Pedale mit der Hand drehen. Schau nach, wo die Kette heruntergefallen ist: vorne bei den Pedalen oder hinten am Hinterrad.'),
  ('Kette wieder auflegen', 2, 'Kette lockern',
    'Hat dein Fahrrad hinten unter den Zahnrädern einen beweglichen Arm (die Gangschaltung), drück ihn mit der Hand nach vorne. Dann wird die Kette locker. Ohne diesen Arm geht es auch so.'),
  ('Kette wieder auflegen', 3, 'Kette auflegen',
    'Leg die Kette oben auf die Zähne des Zahnrads, von dem sie gefallen ist. Ein kurzes Stück reicht, die Kette muss nicht rundherum liegen.'),
  ('Kette wieder auflegen', 4, 'Pedale drehen',
    'Dreh die Pedale langsam vorwärts. Die Kette läuft dabei von selbst ganz auf das Zahnrad.'),
  ('Kette wieder auflegen', 5, 'Prüfen',
    'Fahr ein kurzes Stück und schalte dabei durch die Gänge. Springt die Kette immer wieder ab oder ist sie so straff, dass sie sich nicht auflegen lässt, sollte eine Werkstatt nachsehen.'),

  ('Sattel einstellen', 1, 'Richtige Höhe finden',
    'Setz dich auf das Fahrrad und stell die Ferse auf das Pedal, wenn es ganz unten ist. Das Bein soll jetzt fast gestreckt sein. Ist es stark gebeugt, muss der Sattel höher. Kommst du nicht bis zum Pedal, muss er tiefer.'),
  ('Sattel einstellen', 2, 'Klemme öffnen',
    'Die Klemme sitzt dort, wo die Sattelstange im Rahmen steckt. Hat sie einen Hebel, klapp ihn auf. Sonst steck den passenden Inbus in die Schraube und dreh ihn ein bis zwei Umdrehungen gegen den Uhrzeigersinn.'),
  ('Sattel einstellen', 3, 'Sattel verschieben',
    'Zieh den Sattel nach oben oder drück ihn nach unten, leichtes Hin- und Herdrehen hilft. Die Markierung „Min“ oder „Max“ an der Sattelstange darf nicht zu sehen sein, sonst steckt die Stange nicht tief genug im Rahmen.'),
  ('Sattel einstellen', 4, 'Sattel gerade ausrichten',
    'Dreh den Sattel so, dass seine Spitze genau nach vorne zum Lenker zeigt.'),
  ('Sattel einstellen', 5, 'Klemme schließen',
    'Dreh die Schraube im Uhrzeigersinn fest, fest aber nicht mit aller Kraft. Einen Hebel klappst du kräftig zu. Lässt er sich ganz leicht schließen, hält er nicht: Hebel öffnen, die Mutter auf der anderen Seite etwas fester drehen und wieder schließen. Zum Schluss prüfen: Der Sattel darf sich mit der Hand nicht mehr drehen lassen.'),

  ('Pedal festziehen', 1, 'Prüfen, was wackelt',
    'Fass das Pedal an und wackle daran. Wackelt das ganze Pedal an der Kurbel (dem Arm, an dem das Pedal sitzt), hilft diese Anleitung. Wackelt nur der Pedalkörper um seine Achse oder die Kurbel selbst, sollte eine Werkstatt nachsehen.'),
  ('Pedal festziehen', 2, 'Schlüssel ansetzen',
    'Setz den Pedalschlüssel (den langen, flachen Schlüssel der Station) zwischen Pedal und Kurbel auf die zwei flachen Stellen der Pedalachse. Hat die Achse dort keine flachen Stellen, steck stattdessen einen großen Inbus von der Innenseite der Kurbel in die Achse.'),
  ('Pedal festziehen', 3, 'In Fahrtrichtung festziehen',
    'Halt den Schlüssel so, dass er nach oben zeigt, und drück ihn nach vorne, also in Fahrtrichtung. So wird jedes Pedal fester, das linke genauso wie das rechte. Halt mit der anderen Hand die Kurbel fest, damit sie sich nicht mitdreht.'),
  ('Pedal festziehen', 4, 'Prüfen',
    'Wackle noch einmal am Pedal, es darf sich jetzt nicht mehr bewegen. Wackelt es weiter, ist vielleicht das Gewinde beschädigt. Dann nicht mehr damit fahren und in eine Werkstatt bringen.')
) as entry (guide_title, position, title, body)
join public.guides guide on guide.title = entry.guide_title;

-- Oberste Ebene des Menüs
insert into public.guide_menu (title, position) values
  ('Reifen & Schlauch', 1),
  ('Kette', 2),
  ('Sattel', 3),
  ('Pedale', 4);

-- Zweite Ebene: Probleme in Alltagssprache, jedes öffnet eine Anleitung
insert into public.guide_menu (parent_id, title, guide_id, position)
select parent.id, entry.title, guide.id, entry.position
from (values
  ('Reifen & Schlauch', 'Reifen ist platt', 'Schlauch flicken', 1),
  ('Reifen & Schlauch', 'Reifen verliert immer wieder Luft', 'Schlauch flicken', 2),
  ('Reifen & Schlauch', 'Reifen ist zu weich', 'Reifen aufpumpen', 3),
  ('Kette', 'Kette ist abgesprungen', 'Kette wieder auflegen', 1),
  ('Sattel', 'Sattel ist zu hoch oder zu tief', 'Sattel einstellen', 1),
  ('Sattel', 'Sattel ist locker oder verdreht', 'Sattel einstellen', 2),
  ('Pedale', 'Pedal wackelt', 'Pedal festziehen', 1)
) as entry (parent_title, title, guide_title, position)
join public.guide_menu parent on parent.title = entry.parent_title and parent.parent_id is null
join public.guides guide on guide.title = entry.guide_title;
