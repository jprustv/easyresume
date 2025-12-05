FROM public.ecr.aws/lambda/nodejs:20

# Install Chromium & Puppeteer dependencies (using dnf, not yum)
RUN dnf install -y \
    atk \
    cups-libs \
    libdrm \
    libXcomposite \
    libXcursor \
    libXdamage \
    libXext \
    libXi \
    libXrandr \
    alsa-lib \
    libXxf86vm \
    libXfixes \
    libXrender \
    libXtst \
    pango \
    libX11 \
    libxcb \
    libxkbcommon \
    at-spi2-atk \
    gtk3 \
    nss \
    nspr \
  && dnf clean all

# Copy function code
WORKDIR /var/task
COPY package*.json ./
RUN npm install --only=prod

COPY . .

# Lambda handler
CMD [ "index.handler" ]