---
layout: default
title: Publications
permalink: /publications/
nav: false
home_style: true # the look of the homepage instead of the theme's
---

<div class="post post-about">
  <section class="home-section home-page" id="publications" aria-labelledby="publications-heading">
    <header class="home-section-heading">
      <h1 id="publications-heading">Publications</h1>
    </header>
    <div class="publications">
      {% bibliography --group_by none %}
    </div>
  </section>
</div>
