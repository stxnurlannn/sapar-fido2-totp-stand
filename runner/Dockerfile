FROM mcr.microsoft.com/playwright:v1.66.1-noble
RUN apt-get update && apt-get install -y --no-install-recommends libnss3-tools && rm -rf /var/lib/apt/lists/*
WORKDIR /runner
COPY package.json ./
RUN npm install --omit=dev && npm cache clean --force
COPY lib ./lib
COPY experiments ./experiments
COPY *.js entrypoint.sh ./
ENV NODE_NO_WARNINGS=1
# pwuser (uid 1000) – нәтиже файлдары хостта root-қа тиесілі болмауы үшін
USER pwuser
ENTRYPOINT ["bash", "/runner/entrypoint.sh"]
CMD ["node", "smoke.js"]
