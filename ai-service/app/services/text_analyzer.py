"""
Extractive text analyzer for research papers.
Uses heuristic section detection + keyword extraction.
Clearly labeled as extractive analysis, not AI generation.
"""
import re
from typing import Dict, List, Any
from collections import Counter


SECTION_PATTERNS = {
    "abstract_summary": [
        r"abstract[\s\S]{0,2000}?(?=\n\s*(?:1\.|introduction|keywords|index terms))",
    ],
    "research_problem": [
        r"(?:problem statement|motivation|challenges?)[\s\S]{0,1500}?(?=\n\s*\d+\.|\n\s*[A-Z][A-Z\s]{3,})",
    ],
    "research_objectives": [
        r"(?:objective|goal|aim|contribution)s?[\s\S]{0,1500}?(?=\n\s*\d+\.|\n\s*[A-Z][A-Z\s]{3,})",
    ],
    "methodology": [
        r"(?:methodology|approach|method|proposed (?:method|approach|system|framework))[\s\S]{0,2000}?(?=\n\s*\d+\.|\n\s*[A-Z][A-Z\s]{3,})",
    ],
    "algorithms_used": [
        r"(?:algorithm|model|architecture|network|classifier|regression|svm|random forest|neural|transformer|bert|gpt|lstm|cnn|rnn)[\s\S]{0,500}",
    ],
    "dataset_used": [
        r"(?:dataset|data set|benchmark|corpus|training data|test data|evaluation data)[\s\S]{0,1000}?(?=\n\s*\d+\.|\n\s*[A-Z][A-Z\s]{3,}|\Z)",
    ],
    "experimental_results": [
        r"(?:result|experiment|evaluation|performance|accuracy|precision|recall|f1|auc|rmse|mae)[\s\S]{0,2000}?(?=\n\s*\d+\.|\n\s*[A-Z][A-Z\s]{3,})",
    ],
    "advantages": [
        r"(?:advantage|benefit|strength|outperform|superior|improvement|better than)[\s\S]{0,1000}",
    ],
    "limitations": [
        r"(?:limitation|drawback|weakness|constraint|future work|not address|does not|cannot|fail)[\s\S]{0,1000}",
    ],
    "future_scope": [
        r"(?:future work|future research|future direction|further research|open question|next step)[\s\S]{0,1000}",
    ],
}

STOP_WORDS = {
    "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
    "of", "with", "by", "from", "as", "is", "was", "are", "were", "be",
    "been", "being", "have", "has", "had", "do", "does", "did", "will",
    "would", "could", "should", "may", "might", "shall", "this", "that",
    "these", "those", "it", "its", "we", "our", "their", "which", "who",
    "can", "also", "such", "both", "each", "than", "then", "so", "if",
    "not", "no", "more", "however", "thus", "therefore", "i", "s", "e",
}


def clean_text(text: str) -> str:
    text = re.sub(r'\s+', ' ', text)
    text = re.sub(r'[^\x00-\x7F]+', ' ', text)
    return text.strip()


def extract_title(text: str) -> str:
    """Heuristically extract paper title from first page text."""
    lines = [l.strip() for l in text.split('\n') if l.strip()]
    # Title is usually one of the first long-ish capitalized lines before "Abstract"
    for line in lines[:15]:
        if 10 < len(line) < 200 and not line.lower().startswith(('abstract', 'author', 'email', 'http', 'doi')):
            return line
    return lines[0] if lines else "Unknown Title"


def extract_keywords(text: str, top_n: int = 15) -> List[str]:
    """Extract top keywords by TF (excluding stop words). Extractive method."""
    words = re.findall(r'\b[a-zA-Z][a-zA-Z\-]{2,}\b', text.lower())
    words = [w for w in words if w not in STOP_WORDS and len(w) > 3]
    counter = Counter(words)

    # Boost domain-specific terms
    domain_terms = {
        'learning', 'neural', 'network', 'model', 'training', 'classification',
        'detection', 'prediction', 'accuracy', 'performance', 'dataset',
        'algorithm', 'deep', 'convolutional', 'transformer', 'attention',
        'optimization', 'evaluation', 'feature', 'extraction', 'semantic',
        'embedding', 'generative', 'adversarial', 'reinforcement', 'unsupervised',
        'supervised', 'nlp', 'computer', 'vision', 'robustness', 'efficiency',
    }
    for term in domain_terms:
        if term in counter:
            counter[term] = int(counter[term] * 1.5)

    return [word for word, _ in counter.most_common(top_n)]


def extract_section(text: str, section_key: str) -> str:
    """Extract text for a given section using regex patterns."""
    patterns = SECTION_PATTERNS.get(section_key, [])
    text_lower = text.lower()

    for pattern in patterns:
        matches = re.findall(pattern, text_lower, re.IGNORECASE | re.MULTILINE)
        if matches:
            snippet = matches[0][:800].strip()
            return clean_text(snippet) or "Not explicitly stated in the document."

    return "Not explicitly stated in the document."


def analyze_paper(full_text: str, file_name: str = "") -> Dict[str, Any]:
    """
    Perform extractive analysis on research paper text.
    Returns structured sections. All findings are extracted from the document;
    nothing is generated or hallucinated.
    """
    cleaned = clean_text(full_text)
    title = extract_title(full_text)
    keywords = extract_keywords(cleaned)

    sections = {}
    for section_key in SECTION_PATTERNS.keys():
        sections[section_key] = extract_section(cleaned, section_key)

    sections["keywords"] = keywords

    # Specific algorithm extraction
    algo_terms = re.findall(
        r'\b(SVM|Random Forest|CNN|RNN|LSTM|GRU|BERT|GPT|Transformer|ResNet|VGG|GAN|'
        r'XGBoost|LightGBM|KNN|K-means|DBSCAN|Decision Tree|Naive Bayes|'
        r'Logistic Regression|Linear Regression|Autoencoder|VAE|Diffusion)\b',
        full_text, re.IGNORECASE
    )
    if algo_terms:
        algo_unique = list(dict.fromkeys(a.upper() for a in algo_terms))[:8]
        sections["algorithms_used"] = "Algorithms/models mentioned in the paper: " + ", ".join(algo_unique)

    # Dataset extraction
    dataset_terms = re.findall(
        r'\b(MNIST|CIFAR|ImageNet|COCO|VOC|Penn Treebank|SQuAD|GLUE|'
        r'UCI|Kaggle|Wikipedia|BookCorpus|CommonCrawl|LibriSpeech|'
        r'[A-Z][A-Z0-9\-]{2,}(?:\s*[Dd]ataset)?)\b',
        full_text
    )
    if dataset_terms:
        ds_unique = list(dict.fromkeys(dataset_terms))[:5]
        sections["dataset_used"] = "Datasets mentioned: " + ", ".join(ds_unique)

    return {
        "title": title,
        "sections": sections,
        "analysis_method": "extractive",
        "disclaimer": (
            "This analysis is extractive — it identifies and quotes relevant passages "
            "from the document. It does not generate or paraphrase content. "
            "Review the original paper for complete accuracy."
        ),
    }
