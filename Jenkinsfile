cat > Jenkinsfile << 'EOF'
pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        timeout(time: 30, unit: 'MINUTES')
    }

    environment {
        APP_IMAGE   = 'color-wheel-picker'
        TEST_IMAGE  = 'color-wheel-picker-test'
        TEST_CNT    = "ccp-test-${BUILD_NUMBER}"
        DEPLOY_PORT = '8090'
    }

    stages {
        stage('Test') {
            steps {
                sh "docker build -f Dockerfile.test -t ${TEST_IMAGE}:${BUILD_NUMBER} ."
                sh "docker create --name ${TEST_CNT} ${TEST_IMAGE}:${BUILD_NUMBER}"
                sh "docker start -a ${TEST_CNT}"
            }
            post {
                always {
                    sh "docker cp ${TEST_CNT}:/app/coverage ./coverage || true"
                    sh "docker rm -f ${TEST_CNT} || true"
                    archiveArtifacts artifacts: 'coverage/**', allowEmptyArchive: true
                }
            }
        }

        stage('Build') {
            steps {
                sh "docker build -t ${APP_IMAGE}:${BUILD_NUMBER} -t ${APP_IMAGE}:latest ."
            }
        }

        stage('Deploy') {
            steps {
                sh 'docker rm -f ccp-prod || true'
                sh "docker run -d --name ccp-prod -p ${DEPLOY_PORT}:8080 ${APP_IMAGE}:${BUILD_NUMBER}"
            }
        }
    }

    post {
        success { echo 'Pipeline zakończony sukcesem. Demo: http://localhost:8090' }
        failure { echo 'Pipeline zakończony błędem. Sprawdź logi poszczególnych etapów.' }
    }
}
EOF