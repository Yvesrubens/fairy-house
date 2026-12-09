/**
 * Pages légales : CGV, Mentions légales, Politique de confidentialité,
 * Politique relative aux cookies.
 *
 * Textes de la version validée fournie par Fairy House (document « CGV Fairy
 * House version clean », décembre 2026). Seuls les faits techniques ont été
 * alignés sur la réalité du site : hébergeur (Vercel, et non OVHcloud qui ne
 * gère que le nom de domaine) et liste détaillée des traceurs.
 */
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useConsent } from '../components/consent/ConsentContext'

const EMAIL = 'contact@fairyhousecollectif.com'
const ADRESSE = '2 Le Grand Leu – 45230 La Chapelle-sur-Aveyron, France'

const link = 'text-fairy-gold hover:underline'

function Mail() {
  return (
    <a href={`mailto:${EMAIL}`} className={link}>
      {EMAIL}
    </a>
  )
}

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={link}>
      {children}
    </a>
  )
}

function Ul({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1 pl-6">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  )
}

function H3({ children }: { children: ReactNode }) {
  return <h3 className="pt-2 font-semibold text-gray-900">{children}</h3>
}

/** Référence légale citée en fin de paragraphe. */
function Ref({ children }: { children: ReactNode }) {
  return <span className="text-sm text-gray-500"> ({children})</span>
}

type Bloc = { titre: string; contenu: ReactNode }

function LegalLayout({
  titre,
  maj,
  intro,
  blocs,
}: {
  titre: string
  maj: string
  intro?: ReactNode
  blocs: Bloc[]
}) {
  return (
    <main className="flex-1">
      <div className="min-h-screen">
        {/* HERO */}
        <section className="relative flex items-center justify-center overflow-hidden bg-fairy-black py-32">
          <div className="relative z-10 container mx-auto px-4 text-center text-white">
            <h1 className="text-4xl md:text-6xl font-bold">{titre}</h1>
          </div>
        </section>

        {/* CONTENU */}
        <section className="py-20 bg-white">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <p className="mb-10 text-sm text-gray-400">
                Dernière mise à jour : {maj}
              </p>
              {intro && (
                <div className="text-lg text-gray-700 leading-relaxed mb-10">
                  {intro}
                </div>
              )}
              <div className="space-y-10">
                {blocs.map((b) => (
                  <div key={b.titre}>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">
                      {b.titre}
                    </h2>
                    <div className="space-y-3 text-gray-700 leading-relaxed">
                      {b.contenu}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}

/* ------------------------------------------------------------------ CGV */
export function CGV() {
  return (
    <LegalLayout
      titre="Conditions générales de vente"
      maj="16 octobre 2026"
      blocs={[
        {
          titre: '1. Qui sommes-nous ?',
          contenu: (
            <>
              <p>
                Fairy House Collectif est une société par actions simplifiée
                unipersonnelle (SASU) immatriculée au RCS de Orléans sous le
                numéro 106 473 978, dont le siège social est situé {ADRESSE}.
              </p>
              <p>
                Fairy House Collectif est une structure dédiée à l'accueil, à la
                création artistique et à l'organisation de séjours, d'ateliers et
                de rencontres.
              </p>
              <p>
                Les présentes conditions générales de vente (CGV) encadrent les
                réservations effectuées auprès de Fairy House Collectif, notamment
                via le site internet www.fairyhousecollectif.com.
              </p>
              <p>
                Contact : <Mail />
              </p>
            </>
          ),
        },
        {
          titre: '2. Les prestations proposées',
          contenu: (
            <>
              <p>La Fairy House propose différentes prestations :</p>
              <Ul
                items={[
                  'des séjours et hébergements ;',
                  'des stages, ateliers et événements ;',
                  'des résidences artistiques ;',
                  'des locations et privatisations du lieu pour des projets artistiques, collectifs ou professionnels.',
                ]}
              />
              <p>
                Les informations propres à chaque prestation — caractéristiques
                essentielles, dates ou période, durée, contenu détaillé, capacité
                d'accueil, prix toutes taxes comprises, éventuels frais
                supplémentaires, conditions de paiement, d'annulation et de
                remboursement, existence ou non d'un droit de rétractation et ses
                modalités — sont présentées sur la page correspondante ou dans le
                devis transmis, de manière lisible et compréhensible avant toute
                réservation.
              </p>
            </>
          ),
        },
        {
          titre: '3. Réservation et paiement',
          contenu: (
            <>
              <p>
                Les réservations peuvent être effectuées via le site internet,
                selon les modalités indiquées pour chaque prestation.
              </p>
              <p>
                La réservation est confirmée lorsque le paiement demandé a été
                validé et que la confirmation de réservation a été envoyée.
              </p>
              <H3>3.1. Étapes de la commande en ligne</H3>
              <p>
                Lorsque la réservation est effectuée par voie électronique sur le
                site www.fairyhousecollectif.com, Fairy House Collectif met à
                disposition les stipulations contractuelles applicables d'une
                manière permettant leur conservation et leur reproduction sur un
                support durable (téléchargement, impression, conservation du
                courriel de confirmation).
              </p>
              <p>L'offre en ligne précise notamment :</p>
              <Ul
                items={[
                  'les différentes étapes à suivre pour conclure le contrat par voie électronique ;',
                  "les moyens techniques permettant au client d'identifier et de corriger les erreurs de saisie avant la validation définitive de la commande ;",
                  'les langues proposées pour la conclusion du contrat, dont la langue française ;',
                  <>
                    le cas échéant, les modalités d'archivage du contrat par Fairy
                    House Collectif et les conditions d'accès au contrat archivé.
                    <Ref>article 1127-1 du Code civil</Ref>
                  </>,
                ]}
              />
              <H3>3.2. Double vérification et correction des erreurs (« double clic »)</H3>
              <p>
                Avant la confirmation définitive de la commande, le client dispose
                d'un récapitulatif lui permettant de vérifier le détail de sa
                réservation (prestations choisies, dates, nombre de personnes, prix
                total, frais éventuels) et de corriger les erreurs éventuelles
                (modification, suppression, ajout).
              </p>
              <p>
                La commande n'est définitivement validée qu'après une seconde
                action de confirmation (« double clic ») par laquelle le client
                exprime son acceptation définitive des prestations et du prix
                total.
              </p>
              <H3>3.3. Bouton de validation avec obligation de paiement</H3>
              <p>
                La fonction utilisée par le client pour valider sa commande
                comporte la mention claire et lisible : « Commande avec obligation
                de paiement » ou toute formule analogue dénuée d'ambiguïté
                indiquant que la passation de la commande oblige à son paiement.
              </p>
              <H3>3.4. Accusé de réception et support durable</H3>
              <p>
                Une fois la commande validée, Fairy House Collectif accuse
                réception sans délai injustifié, par voie électronique, de la
                commande adressée. La confirmation de réservation, comprenant les
                informations précontractuelles et contractuelles essentielles, est
                fournie sur un support durable (courriel récapitulatif pouvant être
                conservé et reproduit).
              </p>
              <p>
                La réservation est considérée comme reçue lorsque le client peut y
                avoir accès (réception du courriel de confirmation ou accès à son
                espace client).
              </p>
              <H3>3.5. Prix, frais et moyens de paiement</H3>
              <p>
                Les tarifs sont indiqués en euros, toutes taxes comprises (TTC). Le
                montant total, les éventuels frais supplémentaires (par exemple,
                frais de dossier, options, taxes de séjour) et les modalités de
                paiement sont présentés de manière claire et non ambiguë avant la
                validation définitive de la commande. Les moyens de paiement
                acceptés et les éventuelles restrictions de livraison ou de
                réservation sont indiqués au plus tard au début du processus de
                commande.
              </p>
              <H3>3.6. Conditions particulières</H3>
              <p>
                Pour les locations, résidences ou privatisations faisant l'objet
                d'un devis ou d'un contrat particulier, les conditions précisées
                dans ce document complètent les présentes CGV. En cas de
                contradiction, les dispositions particulières convenues entre les
                parties prévalent dans les limites autorisées par la loi.
              </p>
            </>
          ),
        },
        {
          titre: '4. Annulation, report et remboursement',
          contenu: (
            <>
              <p>
                La Fairy House privilégie, lorsque cela est possible, une approche
                souple et la recherche de solutions adaptées à chaque situation.
              </p>
              <H3>4.1. Annulation par la personne ayant réservé</H3>
              <p>
                Toute demande d'annulation ou de report doit être adressée par
                écrit à <Mail />, en précisant la prestation concernée et la
                référence de réservation.
              </p>
              <p>
                Selon la prestation, la date de la demande et les possibilités
                d'organisation, Fairy House Collectif pourra proposer :
              </p>
              <Ul
                items={[
                  'un report à une autre date, sous réserve de disponibilité ;',
                  "un avoir, avec l'accord de la personne concernée ;",
                  'un remboursement total ou partiel, selon les conditions applicables.',
                ]}
              />
              <p>
                Les conditions particulières présentées lors de la réservation
                précisent les modalités applicables à chaque prestation, notamment
                les délais d'annulation, les éventuels frais et les conditions de
                remboursement.
              </p>
              <p>
                Lorsqu'aucune condition particulière n'a été définie, la demande
                est étudiée au cas par cas, dans le respect des droits applicables
                à la prestation.
              </p>
              <p>
                Les conditions d'annulation, de report et de remboursement sont
                communiquées avant la conclusion du contrat, de manière lisible et
                compréhensible, et rappelées dans la confirmation de réservation
                sur support durable.
              </p>
              <H3>4.2. Modification ou annulation par Fairy House Collectif</H3>
              <p>
                Si Fairy House Collectif doit modifier ou annuler une prestation,
                les personnes concernées sont informées dans les meilleurs délais.
              </p>
              <p>
                Une solution adaptée est proposée, pouvant notamment prendre la
                forme d'un report ou d'un remboursement des sommes versées pour la
                prestation annulée, selon la situation et les obligations légales
                applicables.
              </p>
              <p>
                Les droits légaux des personnes ayant réservé restent applicables,
                quelles que soient les possibilités de report proposées.
              </p>
              <p>
                En cas d'annulation d'une prestation pour un motif légitime (par
                exemple, indisponibilité du lieu, impossibilité d'exécuter la
                prestation pour des raisons de sécurité ou de force majeure), Fairy
                House Collectif proposera au client, selon le cas :
              </p>
              <Ul
                items={[
                  'un report à une date ultérieure ;',
                  'un avoir valable sur une période déterminée ;',
                  "le remboursement des sommes versées pour la prestation annulée, lorsque la loi l'exige ou lorsque aucun report n'est possible.",
                ]}
              />
              <p>
                Ces solutions n'affectent pas les droits légaux du client,
                notamment en matière de responsabilité et de remboursement lorsque
                la prestation n'a pas été exécutée.
              </p>
            </>
          ),
        },
        {
          titre: "5. Conditions d'accueil et respect des personnes",
          contenu: (
            <>
              <p>
                La Fairy House est un lieu d'accueil, de création et de rencontre.
                Le respect des personnes, du consentement, des limites
                individuelles et des rythmes de chacun·e est essentiel.
              </p>
              <p>
                Les personnes accueillies s'engagent à respecter les lieux, les
                équipements, les consignes de sécurité et les autres
                participant·es.
              </p>
              <p>
                Pour certains stages ou événements, des règles complémentaires
                peuvent être communiquées avant ou pendant la prestation. Elles
                doivent être respectées par l'ensemble des personnes présentes.
              </p>
              <p>
                Tout comportement mettant en danger une personne, portant atteinte
                à son intégrité ou contrevenant gravement aux règles de sécurité
                peut entraîner des mesures adaptées, dans le respect de la
                réglementation et des droits de chacun·e.
              </p>
              <H3>5.1. Règles de séjour et de vie collective</H3>
              <p>Les personnes accueillies s'engagent notamment à :</p>
              <Ul
                items={[
                  'respecter les autres participant·es, le personnel et les intervenant·es ;',
                  'respecter les consignes de sécurité, les horaires, les espaces communs et les zones réservées ;',
                  "s'abstenir de tout comportement violent, discriminatoire, harcelant ou portant atteinte à la dignité ou à l'intégrité des personnes ;",
                  'respecter les règles spécifiques communiquées pour certains stages, ateliers ou événements (par exemple, règles de confidentialité, de non-consommation de substances, de respect du sommeil et du repos).',
                ]}
              />
              <H3>5.2. Sécurité et exclusion pour motif grave</H3>
              <p>
                En cas de comportement mettant en danger une personne, portant
                atteinte à son intégrité, contrevenant gravement aux règles de
                sécurité ou perturbant de manière grave le déroulement de la
                prestation, Fairy House Collectif pourra, après échange et dans le
                respect des droits de chacun·e :
              </p>
              <Ul
                items={[
                  'rappeler les règles applicables ;',
                  "prendre des mesures adaptées (par exemple, limitation de l'accès à certaines activités, accompagnement spécifique) ;",
                  "et, en cas de persistance ou de gravité du comportement, décider l'exclusion de la personne de la prestation ou du lieu, sans remboursement des sommes versées lorsque l'exclusion résulte d'une faute grave du client, sous réserve des dispositions impératives applicables.",
                ]}
              />
            </>
          ),
        },
        {
          titre: '6. Responsabilité et sécurité',
          contenu: (
            <>
              <p>
                Chaque personne s'engage à respecter les consignes de sécurité et
                à utiliser les équipements conformément à leur destination.
              </p>
              <p>
                Fairy House Collectif met en œuvre les mesures relevant de sa
                responsabilité pour assurer le bon déroulement des prestations. Sa
                responsabilité s'apprécie conformément aux dispositions légales
                applicables.
              </p>
              <p>
                Fairy House Collectif est ainsi responsable de plein droit de la
                bonne exécution des prestations prévues au contrat, qu'elles
                soient exécutées par elle-même ou par des prestataires, sans
                préjudice de son droit de recours contre ces derniers, dans les
                limites prévues par la loi.
              </p>
              <p>
                La responsabilité de Fairy House Collectif peut toutefois être
                écartée ou limitée lorsque le dommage résulte :
              </p>
              <Ul
                items={[
                  "d'un cas de force majeure, au sens de la loi et de la jurisprudence (événement extérieur, imprévisible et irrésistible) ;",
                  "du fait imprévisible et insurmontable d'un tiers au contrat ;",
                  "ou d'une faute du client ou de la personne accueillie, notamment en cas de non-respect des consignes de sécurité ou des règles de séjour.",
                ]}
              />
              <p>
                Les participant·es restent responsables de leurs effets personnels
                et de leurs actes, dans les limites prévues par la loi. Fairy House
                Collectif ne peut être tenue responsable des pertes, vols ou
                détériorations d'effets personnels, sauf faute prouvée de sa part.
              </p>
              <p>
                Les activités présentant des risques particuliers peuvent faire
                l'objet de consignes ou de conditions complémentaires communiquées
                avant la prestation ; il appartient aux participant·es de vérifier
                qu'ils disposent des aptitudes physiques et psychiques nécessaires
                et des assurances éventuellement requises.
              </p>
            </>
          ),
        },
        {
          titre: '7. Droit de rétractation',
          contenu: (
            <>
              <H3>
                7.1. Absence de droit de rétractation pour les hébergements et
                activités de loisirs à dates déterminées
              </H3>
              <p>Pour les contrats ayant pour objet :</p>
              <Ul
                items={[
                  "des prestations de services d'hébergement, autres que d'hébergement résidentiel, qui doivent être fournies à une date ou à une période déterminée ;",
                  'des activités de loisirs qui doivent être fournies à une date ou à une période déterminée (par exemple, stages, ateliers, événements datés),',
                ]}
              />
              <p>
                le client ne bénéficie pas du droit légal de rétractation prévu
                pour les contrats conclus à distance ou hors établissement.
              </p>
              <p>
                Cette information est communiquée au client avant la conclusion du
                contrat, de manière claire et compréhensible, pour chaque
                prestation concernée.
              </p>
              <H3>7.2. Droit de rétractation de 14 jours pour les autres prestations</H3>
              <p>
                Pour les autres prestations ou biens éventuellement proposés par
                Fairy House Collectif qui ne relèvent pas des exceptions légales
                (par exemple, vente de certains biens, prestations de services non
                datées de manière déterminée), le client consommateur dispose d'un
                délai de quatorze (14) jours pour exercer son droit de
                rétractation, sans avoir à motiver sa décision ni à supporter
                d'autres coûts que ceux prévus par la loi.
              </p>
              <p>Le délai de quatorze jours court :</p>
              <Ul
                items={[
                  'pour les contrats de prestation de services : à compter du jour de la conclusion du contrat ;',
                  'pour les contrats de vente de biens : à compter du jour de la réception du bien par le client ou un tiers désigné, autre que le transporteur.',
                ]}
              />
              <H3>7.3. Modalités d'exercice du droit de rétractation</H3>
              <p>
                Le client peut exercer son droit de rétractation en adressant à
                Fairy House Collectif, avant l'expiration du délai de quatorze
                jours, une déclaration dénuée d'ambiguïté exprimant sa volonté de
                se rétracter (par exemple, courrier postal ou courriel), ou en
                utilisant le formulaire type de rétractation reproduit ci-dessous.
              </p>
              <p>
                La rétractation peut être adressée à :
                <br />
                Fairy House Collectif
                <br />
                Adresse postale : {ADRESSE}
                <br />
                Adresse e-mail : <Mail />
              </p>
              <p>
                Fairy House Collectif envoie au client un accusé de réception de la
                rétractation sur support durable (courriel ou courrier).
              </p>
              <H3>7.4. Formulaire type de rétractation</H3>
              <p>Vous pouvez utiliser le modèle suivant :</p>
              <div className="space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-5 text-sm">
                <p className="font-semibold text-gray-900">Formulaire de rétractation</p>
                <p className="italic text-gray-500">
                  (Veuillez compléter et renvoyer ce formulaire uniquement si vous
                  souhaitez vous rétracter du contrat)
                </p>
                <p>
                  À l'attention de Fairy House Collectif, {ADRESSE} – {EMAIL}
                </p>
                <p>
                  Je/Nous (……) vous notifie/notifions par la présente ma/notre
                  rétractation du contrat portant sur la prestation de services /
                  la vente du bien (……) ci-dessous :
                </p>
                <p>Commandé le (……) / reçu le (……)</p>
                <p>Nom du/des consommateur(s) : ……</p>
                <p>Adresse du/des consommateur(s) : ……</p>
                <p>
                  Signature du/des consommateur(s) (en cas de notification du
                  présent formulaire sur papier) : ……
                </p>
                <p>Date : ……</p>
              </div>
              <H3>7.5. Effets de la rétractation</H3>
              <p>
                En cas de rétractation d'un contrat de prestation de services,
                Fairy House Collectif rembourse au client tous les paiements reçus,
                au plus tard quatorze jours à compter du jour où elle est informée
                de la décision de rétractation. Si le client a demandé
                expressément le commencement de la prestation avant la fin du
                délai de rétractation, il peut être tenu de payer un montant
                proportionnel à ce qui a été fourni jusqu'à la communication de sa
                décision de se rétracter, conformément à la loi.
                <Ref>article L221-5 du Code de la consommation</Ref>
              </p>
              <p>
                En cas de rétractation d'un contrat de vente de biens, le client
                renvoie ou restitue le bien à Fairy House Collectif dans un délai
                de quatorze jours suivant la communication de sa décision de se
                rétracter ; les frais de renvoi peuvent être à la charge du client
                lorsque cette information lui a été communiquée préalablement.
              </p>
              <H3>7.6. Autres exceptions au droit de rétractation</H3>
              <p>
                Outre les hébergements et activités de loisirs à dates
                déterminées, le droit de rétractation ne peut être exercé pour les
                contrats listés par la loi (par exemple, biens confectionnés selon
                les spécifications du consommateur ou nettement personnalisés,
                biens susceptibles de se détériorer rapidement, contenus
                numériques fournis sans support matériel dont l'exécution a
                commencé avec l'accord exprès du consommateur et la reconnaissance
                de la perte de son droit de rétractation, etc.).
              </p>
            </>
          ),
        },
        {
          titre: '8. Réclamations et règlement des litiges',
          contenu: (
            <>
              <H3>8.1. Réclamations</H3>
              <p>
                Toute réclamation relative aux prestations fournies par Fairy House
                Collectif peut être adressée :
              </p>
              <Ul
                items={[
                  <>
                    par e-mail : <Mail />
                  </>,
                  <>par courrier : Fairy House Collectif, {ADRESSE}.</>,
                ]}
              />
              <p>
                Fairy House Collectif s'efforce de traiter les réclamations dans un
                délai raisonnable et de proposer une solution amiable.
              </p>
              <H3>8.2. Médiation de la consommation</H3>
              <p>
                Lorsque la personne ayant réservé est un consommateur et que le
                différend n'a pas pu être résolu directement dans le cadre d'une
                réclamation préalable, elle a le droit de recourir gratuitement à
                un médiateur de la consommation en vue de la résolution amiable du
                litige qui l'oppose à Fairy House Collectif.
                <Ref>article L612-1 du Code de la consommation</Ref>
              </p>
              <p>
                Fairy House Collectif garantit au consommateur le recours effectif
                à un dispositif de médiation de la consommation et permet,
                lorsqu'il existe un médiateur dont la compétence s'étend à
                l'ensemble des entreprises de son domaine d'activité, d'y
                recourir.
              </p>
              <p>Le médiateur de la consommation dont relève Fairy House Collectif est :</p>
              <Ul
                items={[
                  <strong key="smp">Société de la Médiation Professionnelle (SMP)</strong>,
                  'Adresse : Alteritae, 5 rue Salvaing, 12000 Rodez',
                  <>
                    Site internet :{' '}
                    <Ext href="https://www.mediateur-consommation-smp.fr">
                      www.mediateur-consommation-smp.fr
                    </Ext>
                  </>,
                ]}
              />
              <p>
                Ces informations sont communiquées de manière visible et lisible
                sur le site internet de Fairy House Collectif, dans les présentes
                CGV et, le cas échéant, sur les bons de commande.
              </p>
              <p>
                Le consommateur peut également consulter le portail public de la
                médiation de la consommation :{' '}
                <Ext href="https://www.economie.gouv.fr/mediation-conso">
                  https://www.economie.gouv.fr/mediation-conso
                </Ext>
                .
              </p>
              <H3>8.3. Procédure de médiation</H3>
              <p>
                Le recours à la médiation n'est possible qu'après une réclamation
                écrite préalable auprès de Fairy House Collectif. Le médiateur peut
                être saisi dans un délai d'un mois à compter de cette réclamation,
                selon les modalités précisées sur son site internet.
              </p>
            </>
          ),
        },
        {
          titre: '9. Acceptation des conditions',
          contenu: (
            <>
              <p>
                La validation d'une réservation implique la prise de connaissance
                et l'acceptation des présentes CGV, ainsi que des éventuelles
                conditions particulières présentées avant le paiement.
              </p>
              <p>
                Les présentes conditions ne peuvent priver les consommateurs des
                droits qui leur sont reconnus par la législation applicable.
              </p>
              <p className="mt-6 text-sm text-gray-500">
                Fairy House Collectif
                <br />
                Contact : {EMAIL}
                <br />
                SIREN : 106 473 978
                <br />
                Siège social : 2 Le Grand Leu – 45230 La Chapelle-sur-Aveyron
              </p>
              <p>
                Les présentes CGV sont mises à disposition sur le site
                www.fairyhousecollectif.com d'une manière permettant leur
                conservation et leur reproduction (téléchargement, impression).
                Elles peuvent être modifiées à tout moment ; la version applicable
                est celle en vigueur au jour de la réservation.
              </p>
            </>
          ),
        },
      ]}
    />
  )
}

/* ----------------------------------------------- Politique relative aux cookies */

// Liste détaillée des traceurs réellement utilisés (cf. src/components/consent).
const TRACEURS: {
  nom: string
  finalite: string
  duree: string
  responsable: string
  consentement: string
}[] = [
  {
    nom: 'fh-cookie-consent-v2 (stockage local)',
    finalite: 'Mémoriser vos choix en matière de cookies',
    duree: '6 mois',
    responsable: 'Fairy House Collectif',
    consentement: 'Non requis (nécessaire)',
  },
  {
    nom: 'sb-…-auth-token (stockage local)',
    finalite: "Session de connexion à l'espace d'administration (équipe Fairy House uniquement)",
    duree: "Jusqu'à la déconnexion",
    responsable: 'Fairy House Collectif — prestataire technique Supabase',
    consentement: 'Non requis (nécessaire)',
  },
  {
    nom: 'Cookies Stripe (__stripe_mid, __stripe_sid…)',
    finalite:
      'Paiement sécurisé et prévention de la fraude, déposés sur la page de paiement Stripe',
    duree: '30 minutes à 1 an',
    responsable: 'Stripe Payments Europe Ltd.',
    consentement: 'Non requis (nécessaire au paiement)',
  },
  {
    nom: '_ga, _ga_SLF2MNXCVM',
    finalite: "Mesure d'audience (Google Analytics 4)",
    duree: '13 mois',
    responsable: 'Fairy House Collectif — destinataire Google Ireland Ltd.',
    consentement: 'Oui (catégorie « Mesure d’audience »)',
  },
  {
    nom: 'Cookies Google (NID, AEC…)',
    finalite: 'Affichage de la carte Google Maps (pages « Le Lieu » et « Contact »)',
    duree: "Jusqu'à 6 mois",
    responsable: 'Google Ireland Ltd.',
    consentement: 'Oui (catégorie « Services externes »)',
  },
]

export function Cookies() {
  const { openPrefs } = useConsent()
  return (
    <LegalLayout
      titre="Politique relative aux cookies"
      maj="7 décembre 2026"
      blocs={[
        {
          titre: "1. Qu'est-ce qu'un cookie ?",
          contenu: (
            <>
              <p>
                Un cookie est un petit fichier ou traceur susceptible d'être
                enregistré sur votre appareil lorsque vous consultez un site
                internet.
              </p>
              <p>
                Il peut servir au fonctionnement du site, à la gestion des
                réservations, à la mesure de fréquentation ou à l'intégration de
                services externes.
              </p>
            </>
          ),
        },
        {
          titre: '2. Quels cookies sont utilisés sur le site ?',
          contenu: (
            <>
              <p>
                Une liste détaillée des cookies et autres traceurs effectivement
                utilisés sur le site, comprenant pour chacun :
              </p>
              <Ul
                items={[
                  'son nom ;',
                  'sa finalité (fonctionnement, mesure d’audience, personnalisation, publicité, etc.) ;',
                  'sa durée de conservation ;',
                  "l'identité des responsables de traitement et, le cas échéant, des destinataires (par exemple, prestataires techniques, services tiers),",
                ]}
              />
              <p>
                est mise à jour et accessible depuis le bandeau de cookies et la
                présente politique, après vérification technique du site.
              </p>
              <div className="overflow-x-auto rounded-xl border border-gray-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-gray-900">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Nom</th>
                      <th className="px-3 py-2 font-semibold">Finalité</th>
                      <th className="px-3 py-2 font-semibold">Durée</th>
                      <th className="px-3 py-2 font-semibold">Responsable / destinataire</th>
                      <th className="px-3 py-2 font-semibold">Consentement</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {TRACEURS.map((t) => (
                      <tr key={t.nom} className="align-top">
                        <td className="px-3 py-2 font-mono text-xs">{t.nom}</td>
                        <td className="px-3 py-2">{t.finalite}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{t.duree}</td>
                        <td className="px-3 py-2">{t.responsable}</td>
                        <td className="px-3 py-2">{t.consentement}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-sm text-gray-500">
                Le site n'utilise aucun cookie publicitaire. Les traceurs soumis à
                consentement ne sont déposés qu'après votre accord.
              </p>
            </>
          ),
        },
        {
          titre: '3. Consentement et gestion des préférences',
          contenu: (
            <>
              <p>
                Le bandeau de cookies affiché lors de votre première visite vous
                permet :
              </p>
              <Ul
                items={[
                  "d'accepter tous les cookies ;",
                  'de refuser tous les cookies non nécessaires ;',
                  'de paramétrer vos choix par catégorie (par exemple : mesure d’audience, services tiers, publicité).',
                ]}
              />
              <p>
                Vous pouvez à tout moment modifier vos préférences en cliquant sur
                le lien « Gérer mes cookies » accessible en bas de page ou dans le
                menu du site. Vos choix sont conservés pendant une durée limitée et
                peuvent être à nouveau sollicités à l'expiration de cette durée ou
                en cas de modification substantielle des finalités.
              </p>
              <p>
                <button
                  type="button"
                  onClick={openPrefs}
                  className="rounded-full bg-fairy-gold px-5 py-2.5 text-sm font-bold text-black transition-colors hover:bg-black hover:text-fairy-gold"
                >
                  Gérer mes cookies
                </button>
              </p>
            </>
          ),
        },
        {
          titre: '4. Comment nous contacter ?',
          contenu: (
            <>
              <p>
                Pour toute question relative aux cookies ou à leur utilisation sur
                le site, vous pouvez écrire à : <Mail />
              </p>
              <p>
                Pour en savoir plus sur les règles applicables, vous pouvez
                consulter le site de la <Ext href="https://www.cnil.fr">CNIL</Ext>.
              </p>
              <p>
                Vous pouvez également exercer vos droits relatifs aux données
                collectées par le biais des cookies (accès, opposition, effacement,
                limitation) en écrivant à <Mail />, comme précisé dans la{' '}
                <Link to="/confidentialite" className={link}>
                  politique de confidentialité
                </Link>
                .
              </p>
            </>
          ),
        },
      ]}
    />
  )
}

/* ---------------------------------------------------------- Mentions légales */
export function MentionsLegales() {
  return (
    <LegalLayout
      titre="Mentions légales"
      maj="7 décembre 2026"
      blocs={[
        {
          titre: 'Éditeur du site',
          contenu: (
            <>
              <p>Le site www.fairyhousecollectif.com est édité par :</p>
              <p className="font-semibold text-gray-900">Fairy House Collectif</p>
              <Ul
                items={[
                  'Forme juridique : société par actions simplifiée unipersonnelle (SASU)',
                  'Siège social : 2 Le Grand Leu, 45230 La Chapelle-sur-Aveyron, France',
                  'SIREN : 106 473 978',
                  'RCS : 106 473 978 Orléans',
                  'Capital social : 3 000 €',
                  <>
                    Adresse e-mail : <Mail />
                  </>,
                ]}
              />
              <p>Directrice de la publication : Aurélie Hazak</p>
              <p>Numéro de TVA intracommunautaire : FR73106473978</p>
            </>
          ),
        },
        {
          titre: 'Hébergement du site',
          contenu: (
            <>
              <p>
                Le site est hébergé par Vercel Inc., 340 S Lemon Ave #4133, Walnut,
                CA 91789, États-Unis — <Ext href="https://vercel.com">vercel.com</Ext>.
              </p>
              <p>
                Le nom de domaine est géré par OVHcloud : OVH SAS, 2 rue
                Kellermann, 59100 Roubaix, France —{' '}
                <Ext href="https://www.ovhcloud.com">www.ovhcloud.com</Ext>.
              </p>
            </>
          ),
        },
        {
          titre: 'Propriété intellectuelle',
          contenu: (
            <>
              <p>
                Les textes, photographies, illustrations, logos et autres contenus
                publiés sur ce site sont protégés par les règles relatives à la
                propriété intellectuelle.
              </p>
              <p>
                Sauf autorisation des titulaires des droits ou exception légale,
                leur reproduction, diffusion ou réutilisation n'est pas autorisée
                sans accord préalable.
              </p>
              <p>
                Les droits des artistes, photographes et autres contributeur·ices
                sont respectés selon les autorisations et crédits applicables.
              </p>
              <p>
                Toute utilisation non autorisée des contenus du site est
                susceptible de constituer une contrefaçon engageant la
                responsabilité de son auteur. Les demandes d'autorisation de
                reproduction ou de représentation doivent être adressées à :{' '}
                <Mail />.
              </p>
            </>
          ),
        },
        {
          titre: 'Données personnelles',
          contenu: (
            <>
              <p>
                Le site peut collecter des données personnelles lorsque vous
                effectuez une réservation, remplissez un formulaire ou contactez
                Fairy House Collectif.
              </p>
              <p>
                Les informations relatives aux finalités, aux bases légales, aux
                destinataires, aux durées de conservation et à l'exercice de vos
                droits sont détaillées dans notre politique de confidentialité.
              </p>
              <p>
                La politique de confidentialité est accessible à l'adresse
                suivante :{' '}
                <Link to="/confidentialite" className={link}>
                  www.fairyhousecollectif.com/confidentialite
                </Link>
              </p>
              <p>
                Pour toute question relative à vos données personnelles, vous
                pouvez écrire à <Mail />
              </p>
            </>
          ),
        },
        {
          titre: 'Contact',
          contenu: (
            <>
              <p>
                Pour toute question concernant le site ou les prestations proposées
                par la Fairy House, vous pouvez nous contacter à l'adresse
                suivante : <Mail />
              </p>
              <p>
                Vous pouvez également nous joindre par courrier à l'adresse du
                siège social : Fairy House Collectif, {ADRESSE}, et, le cas
                échéant, par téléphone au{' '}
                <a href="tel:+33671398807" className={link}>
                  06 71 39 88 07
                </a>
                .
              </p>
            </>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------- Politique de confidentialité */
export function Confidentialite() {
  return (
    <LegalLayout
      titre="Politique de confidentialité"
      maj="7 décembre 2026"
      blocs={[
        {
          titre: '1. Responsable du traitement',
          contenu: (
            <>
              <p>
                Le responsable du traitement des données personnelles collectées
                sur le site est Fairy House Collectif.
              </p>
              <p>
                Contact : <Mail />.
                <br />
                Adresse postale : Fairy House Collectif, {ADRESSE}.
              </p>
            </>
          ),
        },
        {
          titre: '2. Quelles données peuvent être collectées ?',
          contenu: (
            <>
              <p>Les catégories de données peuvent notamment comprendre :</p>
              <Ul
                items={[
                  <>
                    <strong>Données d'identification</strong> : nom, prénom,
                    civilité, date de naissance (le cas échéant) ;
                  </>,
                  <>
                    <strong>Données de contact</strong> : adresse postale, adresse
                    e-mail, numéro de téléphone ;
                  </>,
                  <>
                    <strong>Données de réservation</strong> : dates de séjour, type
                    de prestation, nombre de participant·es, préférences
                    éventuelles ;
                  </>,
                  <>
                    <strong>Données de paiement</strong> : informations liées au
                    règlement (montant, date, moyen de paiement), sans conservation
                    des données complètes de carte bancaire par Fairy House
                    Collectif lorsque le paiement est opéré via un prestataire
                    sécurisé ;
                  </>,
                  <>
                    <strong>Données d'échanges</strong> : contenu des messages
                    envoyés via les formulaires de contact ou par e-mail ;
                  </>,
                  <>
                    <strong>Données techniques de navigation</strong> : adresse IP,
                    logs de connexion, cookies et autres traceurs, selon les
                    paramètres de votre navigateur et vos choix de consentement.
                  </>,
                ]}
              />
            </>
          ),
        },
        {
          titre: '3. Pourquoi ces données sont-elles utilisées ?',
          contenu: (
            <>
              <p>Les données peuvent être utilisées pour :</p>
              <Ul
                items={[
                  'répondre aux demandes de renseignements ;',
                  'gérer les réservations, paiements, annulations et remboursements ;',
                  'organiser les séjours, ateliers, stages et résidences ;',
                  'assurer le suivi administratif et comptable ;',
                  'respecter les obligations légales ;',
                  'assurer la sécurité et le bon fonctionnement du site.',
                ]}
              />
              <p>
                Toute utilisation à des fins de communication commerciale doit
                respecter les règles applicables.
              </p>
              <p>Les données sont traitées pour les finalités suivantes :</p>
              <Ul
                items={[
                  <>
                    <strong>Gestion des demandes et des réservations</strong> :
                    traitement des demandes d'information, des devis, des
                    réservations, des annulations et des remboursements (base
                    légale : exécution du contrat ou mesures précontractuelles) ;
                  </>,
                  <>
                    <strong>Organisation des prestations</strong> : préparation et
                    suivi des séjours, ateliers, stages et résidences (base légale
                    : exécution du contrat) ;
                  </>,
                  <>
                    <strong>Gestion administrative et comptable</strong> :
                    établissement des factures, tenue de la comptabilité, gestion
                    des obligations fiscales et sociales (base légale : obligation
                    légale) ;
                  </>,
                  <>
                    <strong>Gestion du site et sécurité</strong> : administration
                    technique du site, sécurité des systèmes d'information,
                    prévention des fraudes (base légale : intérêt légitime) ;
                  </>,
                  <>
                    <strong>Communication et information</strong> : envoi
                    d'informations relatives aux prestations réservées ; envoi
                    éventuel de communications commerciales ou de newsletters, sous
                    réserve de votre consentement ou des conditions légales
                    applicables (base légale : consentement ou intérêt légitime,
                    selon le cas) ;
                  </>,
                  <>
                    <strong>Respect des obligations légales</strong> : réponse aux
                    demandes des autorités, gestion des droits des personnes,
                    respect des obligations en matière de médiation de la
                    consommation et de protection des consommateurs (base légale :
                    obligation légale).
                  </>,
                ]}
              />
            </>
          ),
        },
        {
          titre: '4. Qui peut accéder aux données ?',
          contenu: (
            <>
              <p>
                Les données peuvent être communiquées, dans la limite de ce qui est
                nécessaire, à :
              </p>
              <Ul
                items={[
                  "les membres de Fairy House Collectif impliqués dans l'organisation des prestations ;",
                  'les prestataires techniques (hébergeur du site, prestataire de paiement, prestataire de réservation en ligne, prestataire de messagerie) ;',
                  'les prestataires comptables ou juridiques (expert-comptable, avocat) ;',
                  "les autorités administratives ou judiciaires, lorsque la loi l'exige.",
                ]}
              />
              <p>
                Une liste des principaux prestataires et de leurs rôles est tenue à
                jour et peut être communiquée sur demande.
              </p>
            </>
          ),
        },
        {
          titre: '5. Combien de temps les données sont-elles conservées ?',
          contenu: (
            <>
              <p>
                Les données sont conservées pendant une durée adaptée à leur
                finalité et aux obligations légales applicables.
              </p>
              <p>
                Les durées précises doivent être définies selon les catégories de
                données, notamment pour les demandes de contact, les réservations,
                les factures et les données techniques.
              </p>
              <p>À titre indicatif :</p>
              <Ul
                items={[
                  <>
                    <strong>Données de demandes de contact</strong> : conservées
                    pendant une durée maximale de 2 ans à compter du dernier
                    échange ;
                  </>,
                  <>
                    <strong>Données de réservation et d'exécution des prestations</strong>{' '}
                    : conservées pendant la durée de la relation contractuelle, puis
                    archivées pendant 5 ans à des fins de preuve ;
                  </>,
                  <>
                    <strong>Données comptables</strong> (factures, pièces
                    justificatives) : conservées pendant la durée légale de
                    conservation (généralement 10 ans) ;
                  </>,
                  <>
                    <strong>Données utilisées à des fins de prospection commerciale</strong>{' '}
                    : conservées pendant 3 ans à compter du dernier contact actif,
                    sauf retrait du consentement ou opposition ;
                  </>,
                  <>
                    <strong>Données techniques de navigation</strong> (logs) :
                    conservées pendant une durée adaptée aux besoins de sécurité et
                    de maintenance, généralement 6 mois à 1 an.
                  </>,
                ]}
              />
            </>
          ),
        },
        {
          titre: '6. Quels sont vos droits ?',
          contenu: (
            <>
              <p>Vous disposez notamment des droits suivants :</p>
              <Ul
                items={[
                  <>
                    <strong>Droit d'accès</strong> : obtenir la confirmation que des
                    données vous concernant sont traitées et en recevoir une copie ;
                  </>,
                  <>
                    <strong>Droit de rectification</strong> : demander la
                    correction de données inexactes ou incomplètes ;
                  </>,
                  <>
                    <strong>Droit à l'effacement</strong> : demander la suppression
                    de vos données dans les cas prévus par la loi ;
                  </>,
                  <>
                    <strong>Droit à la limitation</strong> : demander la limitation
                    du traitement dans certains cas ;
                  </>,
                  <>
                    <strong>Droit d'opposition</strong> : vous opposer, pour des
                    raisons tenant à votre situation particulière, à certains
                    traitements fondés sur l'intérêt légitime, et à tout moment au
                    traitement de vos données à des fins de prospection ;
                  </>,
                  <>
                    <strong>Droit à la portabilité</strong> : recevoir les données
                    que vous avez fournies dans un format structuré, couramment
                    utilisé et lisible par machine, lorsque le traitement est fondé
                    sur votre consentement ou sur un contrat et effectué à l'aide
                    de procédés automatisés.
                  </>,
                ]}
              />
              <p>
                Vous pouvez exercer ces droits en écrivant à <Mail /> ou par
                courrier à l'adresse du siège social. Vous disposez également du
                droit d'introduire une réclamation auprès de la Commission
                nationale de l'informatique et des libertés (CNIL) :{' '}
                <Ext href="https://www.cnil.fr">www.cnil.fr</Ext> – 3 Place de
                Fontenoy – TSA 80715 – 75334 Paris Cedex 07.
              </p>
            </>
          ),
        },
        {
          titre: '7. Sécurité',
          contenu: (
            <>
              <p>
                Fairy House Collectif met en œuvre des mesures adaptées pour
                protéger les données personnelles contre les accès non autorisés,
                la perte, l'altération ou la divulgation.
              </p>
              <p>Ces mesures peuvent inclure notamment :</p>
              <Ul
                items={[
                  'des dispositifs de sécurité informatique (pare-feu, mises à jour, sauvegardes) ;',
                  'des restrictions d’accès aux données aux seules personnes habilitées ;',
                  'des clauses de confidentialité avec les prestataires.',
                ]}
              />
            </>
          ),
        },
        {
          titre: '8. Cookies',
          contenu: (
            <p>
              Les informations relatives aux cookies et autres traceurs sont
              disponibles dans notre{' '}
              <Link to="/cookies" className={link}>
                politique relative aux cookies
              </Link>
              .
            </p>
          ),
        },
        {
          titre: '9. Mise à jour',
          contenu: (
            <p>
              Cette politique peut être mise à jour pour tenir compte des
              évolutions du site, des outils utilisés ou de la réglementation. Pour
              toute question, vous pouvez écrire à <Mail />
            </p>
          ),
        },
      ]}
    />
  )
}
