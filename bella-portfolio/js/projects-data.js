/* =========================================================
   PROJECT LIST — the one place to add / edit projects.
   (The Studio Desk can update this file for you.)

   Every project here shows up on the Projects page.
   Projects with `featured: true` show on the Home page (first 3).

   Fields:
     slug     – the file name of the project page, without .html
                (the page lives in /projects/<slug>.html)
     title    – project name
     category – short label, e.g. "Woodworking"
     year     – e.g. "2026"
     image    – card image, path from the site root
     alt      – description of the image for screen readers
     blurb    – one or two sentences shown on the project card
     featured – true to show on the Home page
   ========================================================= */

window.PROJECTS = [
  {
    slug: "wooden-frame",
    title: "Wooden Frame",
    category: "Woodworking",
    year: "2026",
    image: "assets/images/wooden-frame/card.jpg",
    alt: "Walnut picture frame with finger-jointed corners",
    blurb: "A 5x7 walnut picture frame with hand-fit finger joints and a hand-carved channel for the glass.",
    featured: true
  },
  {
    // TEMPORARY COPY of Wooden Frame — will be replaced with the second project
    slug: "wooden-frame-2",
    title: "Wooden Frame",
    category: "Woodworking",
    year: "2026",
    image: "assets/images/wooden-frame/card.jpg",
    alt: "Walnut picture frame with finger-jointed corners",
    blurb: "A 5x7 walnut picture frame with hand-fit finger joints and a hand-carved channel for the glass.",
    featured: true
  }
];
