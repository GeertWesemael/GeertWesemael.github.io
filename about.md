---
layout: page
title: "About & Connect"
permalink: /about/
---

<div class="about-intro-section">
  {% if site.author.avatar and site.author.avatar != "" %}
    <img src="{{ site.author.avatar | relative_url }}" alt="{{ site.author.name }}" class="about-profile-img">
  {% endif %}
  <p class="about-lead">
    Hello, I'm <strong>Geert Wesemael</strong>, an Integration Specialist focusing on the IBM integration software ecosystem, containerized middleware, and enterprise architectures.
  </p>
</div>

<p class="about-bio-text">
  I enjoy thinking with organizations about their integration challenges and make the most of their existing technology. Is it moving from on-premises environments to hybrid and cloud-native architectures, or the other way around, I can help in both directions. Let us modernize connectivity, embrace containerization, and introduce event-driven approaches where they make sense. My philosophy is simple: technology should solve problems, not create new ones. Let's build smarter, simpler, and more maintainable integration architectures.
</p>

<div class="about-card">
  <h3 class="about-card-title">🛠️ Technical Focus</h3>
  <ul class="about-card-list">
    <li><strong>IBM webMethods</strong>: Integration Server, Trading Networks, MWS, WPM, and Microservices Runtime.</li>
    <li><strong>IBM API Connect (APIC)</strong>: Gateways, policy enforcement and lifecycle management.</li>
    <li><strong>Messaging & Events</strong>: IBM MQ, IBM Event Streams, and Apache Kafka.</li>
    <li><strong>Containers & DevOps</strong>: Docker, Kubernetes/EKS, OpenShift and pipelines.</li>
    <li><strong>B2B Integration</strong>: Trading partner management, EDI, SFTP, and transactional flows.</li>
  </ul>
</div>

<div class="about-card about-card-highlight">
  <h3 class="about-card-title">💡 Suggest an Article Topic or Say Hi</h3>
  <p class="about-card-desc">
    Are you struggling with a specific problem in IBM API Connect, webMethods, MQ, containers … ? Feel free to reach out via <a href="{{ site.author.linkedin }}" target="_blank" rel="noopener noreferrer">LinkedIn</a> or <a href="mailto:{{ site.author.email }}">Email</a>.
  </p>
</div>
