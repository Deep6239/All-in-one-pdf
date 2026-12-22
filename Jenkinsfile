pipeline{
    agent any

    options{
        timestamps()
        disableConcurrentBuilds()
        timeout(time:30, unit: 'MINUTES')
    }

    environment {
        AWS_REGION = 'ap-southeast-2'

        EKS_CLUSTER_NAME = 'jenkins'
        K8S_NAMESPACE = 'dev'

        FRONTEND_REPO = 'rolling-update-frontend'
        BACKEND_REPO  = 'rolling-update-backend'
    }

    stages{
        stage('Get AWS Account Details') {
            steps {
                script {
                    env.AWS_ACCOUNT_ID = sh(
                        script: 'aws sts get-caller-identity --query Account --output text',
                        returnStdout: true
                    ).trim()

                    env.ECR_REGISTRY = "${env.AWS_ACCOUNT_ID}.dkr.ecr.${env.AWS_REGION}.amazonaws.com"
                }
            }
        }

        stage('Checkout') {
            steps {
                checkout scm

                script {
                    env.IMAGE_TAG = sh(
                        script: 'git rev-parse --short=7 HEAD',
                        returnStdout: true
                    ).trim()

                    echo "Building application version: ${env.IMAGE_TAG}"
                }
            }
        }

        stage('Validate Source') {
            steps {
                sh '''
                    set -e

                    test -f frontend/Dockerfile
                    test -f backend/Dockerfile

                    test -f frontend/package.json
                    test -f backend/package.json

                    test -f kubernetes/frontend/deployment.yml
                    test -f kubernetes/backend/deployment.yml

                    test -d kubernetes

                    echo "Source validation successful"
                '''
            }
        }

        stage('Install Dependencies and Test') {
            steps {
                sh '''
                    set -e

                    cd frontend
                    npm ci
                    npm test --if-present

                    cd ../backend
                    npm ci
                    npm test --if-present
                '''
            }
        }

        stage('Build Docker Images') {
            steps {
                sh '''
                    set -e

                    docker build \
                      -t ${FRONTEND_REPO}:${IMAGE_TAG} \
                      ./frontend

                    docker build \
                      -t ${BACKEND_REPO}:${IMAGE_TAG} \
                      ./backend
                '''
            }
        }

        stage('Login to Amazon ECR') {
            steps {
                sh '''
                    set -e

                    aws ecr get-login-password \
                      --region ${AWS_REGION} | \
                    docker login \
                      --username AWS \
                      --password-stdin ${ECR_REGISTRY}
                '''
            }
        }

        stage('Push Images to ECR') {
            steps {
                sh '''
                    set -e

                    docker tag \
                      ${FRONTEND_REPO}:${IMAGE_TAG} \
                      ${ECR_REGISTRY}/${FRONTEND_REPO}:${IMAGE_TAG}

                    docker tag \
                      ${BACKEND_REPO}:${IMAGE_TAG} \
                      ${ECR_REGISTRY}/${BACKEND_REPO}:${IMAGE_TAG}

                    docker push \
                      ${ECR_REGISTRY}/${FRONTEND_REPO}:${IMAGE_TAG}

                    docker push \
                      ${ECR_REGISTRY}/${BACKEND_REPO}:${IMAGE_TAG}
                '''
            }
        }

        stage('Configure EKS Access') {
            steps {
                sh '''
                    set -e

                    aws eks update-kubeconfig \
                      --region ${AWS_REGION} \
                      --name ${EKS_CLUSTER_NAME}

                    kubectl get deployments \
                      -n ${K8S_NAMESPACE}
                '''
            }
        }

        stage('Deploy to EKS') {
            steps {
                sh '''
                    set -e

                    kubectl apply -f kubernetes/frontend/deployment.yml \
                      -n ${K8S_NAMESPACE}

                    kubectl apply -f kubernetes/backend/deployment.yml \
                      -n ${K8S_NAMESPACE}

                    kubectl set image deployment/frontend \
                      frontend=${ECR_REGISTRY}/${FRONTEND_REPO}:${IMAGE_TAG} \
                      -n ${K8S_NAMESPACE}

                    kubectl set image deployment/backend \
                      backend=${ECR_REGISTRY}/${BACKEND_REPO}:${IMAGE_TAG} \
                      -n ${K8S_NAMESPACE}
                '''
            }
        }

        stage('Verify Rolling Update') {
            steps {
                sh '''
                    set -e

                    kubectl rollout status deployment/frontend \
                      -n ${K8S_NAMESPACE} \
                      --timeout=180s

                    kubectl rollout status deployment/backend \
                      -n ${K8S_NAMESPACE} \
                      --timeout=180s

                    kubectl get pods -n ${K8S_NAMESPACE}

                    kubectl get deployments -n ${K8S_NAMESPACE}
                '''
            }
        }
    }

    post {
        success {
            echo "Deployment successful. Image tag: ${env.IMAGE_TAG}"
        }

        failure {
            echo 'Pipeline failed. Check the failed stage and Kubernetes rollout status.'
        }

        always {
            sh 'docker image prune -f || true'
        }
    }
}